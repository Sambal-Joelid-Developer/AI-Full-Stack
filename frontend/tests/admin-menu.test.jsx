import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { bukaAdmin, pasangApi, permintaan } from "./helpers/admin";

// Mengecilkan foto butuh canvas sungguhan; di tes cukup dianggap sudah jadi WebP.
vi.mock("../src/utils/imageUpload", () => ({
  shrinkImage: vi.fn(async () => new Blob(["foto"], { type: "image/webp" })),
}));

const FOTO_ID = "7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c";
let menu;
let catatan;

const item = (id, name, category, price, extra = {}) => ({ id, name, category, price, available: true, id_image: null, image_url: null, ...extra });

beforeEach(() => {
  menu = {
    "cabang-cervino": { items: [item("3", "Ayam", "Lauk", 20000), item("5", "Lele", "Lauk", 15000), item("30", "Es Teh", "Minuman", 5000)], others: [item("16", "Pete", "Sayur")] },
    "cabang-rusun": { items: [item("5", "Lele", "Lauk", 16000, { available: false })], others: [item("3", "Ayam", "Lauk"), item("16", "Pete", "Sayur")] },
  };
  catatan = pasangApi(({ method, path, query, isi }) => {
    if (path === "/admin/branches") {
      return [
        { id_store: "cabang-cervino", nama_cabang: "Cervino", jumlah_pic: 0 },
        { id_store: "cabang-rusun", nama_cabang: "Rusun", jumlah_pic: 0 },
      ];
    }
    if (path === "/admin/menu" && method === "GET") return menu[query.store];
    if (path === "/admin/menu" && method === "POST") return item("40", isi.name, isi.category, isi.stores[0].price);
    if (path === "/admin/images") return { id_image: FOTO_ID, url: `/api/v1/images/${FOTO_ID}` };
    if (path.startsWith("/admin/menu/") && ["PUT", "PATCH", "DELETE"].includes(method)) return isi ?? null;
    if (path === "/admin/menu/copy") return { added: 2 };
    return undefined;
  });
});

afterEach(() => vi.restoreAllMocks());

const baris = (nama) => screen.getByText(nama, { selector: "td *, td" }).closest("tr");

test("menu cabang pertama tampil, lalu ikut berganti saat cabang dipilih", async () => {
  await bukaAdmin("/admin/menu");
  expect(await screen.findByText("Rp 15.000")).toBeTruthy();
  expect(permintaan(catatan, "GET", "/admin/menu")[0].query).toEqual({ store: "cabang-cervino" });

  fireEvent.change(screen.getByLabelText("Pilih cabang"), { target: { value: "cabang-rusun" } });
  expect(await screen.findByText("Rp 16.000")).toBeTruthy();
  expect(within(baris("Lele")).getByText("Habis")).toBeTruthy();
});

test("harga dan status habis disimpan untuk cabang yang dipilih saja", async () => {
  await bukaAdmin("/admin/menu");
  fireEvent.click(await screen.findByRole("button", { name: "Ubah Lele" }));
  const form = await screen.findByRole("dialog");
  fireEvent.change(within(form).getByLabelText(/Harga di Cervino/), { target: { value: "17000" } });
  fireEvent.click(within(form).getByLabelText(/Sedang habis/));
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));

  await waitFor(() => expect(permintaan(catatan, "PUT", "/admin/menu/5/stores/cabang-cervino")[0]?.isi).toEqual({ price: 17000, available: false }));
  // nama, kategori, foto tidak diubah, jadi tidak perlu PATCH
  expect(permintaan(catatan, "PATCH", "/admin/menu/5")).toEqual([]);
  expect(await screen.findByText("Lele di Cervino tersimpan.")).toBeTruthy();
});

test("harga diperiksa dulu sebelum dikirim", async () => {
  await bukaAdmin("/admin/menu");
  fireEvent.click(await screen.findByRole("button", { name: "Ubah Lele" }));
  const form = await screen.findByRole("dialog");
  const harga = within(form).getByLabelText(/Harga di Cervino/);
  expect(harga.getAttribute("inputmode")).toBe("numeric");
  fireEvent.change(harga, { target: { value: "" } });
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));
  expect(await within(form).findByText("Harga wajib diisi.")).toBeTruthy();
  expect(permintaan(catatan, "PUT", "/admin/menu/5/stores/cabang-cervino")).toEqual([]);
});

test("menu baru dipasang ke cabang yang dicentang, masing-masing dengan harganya", async () => {
  await bukaAdmin("/admin/menu");
  fireEvent.click(await screen.findByRole("button", { name: "Tambah Menu" }));
  const form = await screen.findByRole("dialog");
  fireEvent.change(within(form).getByLabelText(/Nama menu/), { target: { value: "Pecel Ayam" } });
  fireEvent.change(within(form).getByLabelText(/Kategori/), { target: { value: "Lauk" } });
  // cabang yang sedang dibuka sudah tercentang
  expect(within(form).getByLabelText("Dijual di Cervino").checked).toBe(true);
  fireEvent.change(within(form).getByLabelText(/Harga di Cervino/), { target: { value: "21000" } });
  fireEvent.click(within(form).getByLabelText("Dijual di Rusun"));
  fireEvent.change(within(form).getByLabelText(/Harga di Rusun/), { target: { value: "22000" } });
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));

  await waitFor(() => expect(permintaan(catatan, "POST", "/admin/menu")[0]?.isi).toEqual({
    name: "Pecel Ayam", category: "Lauk", id_image: null,
    stores: [{ id_store: "cabang-cervino", price: 21000 }, { id_store: "cabang-rusun", price: 22000 }],
  }));
  expect(await screen.findByText("Pecel Ayam ditambahkan.")).toBeTruthy();
});

test("foto baru dikecilkan, diunggah, lalu dipasang ke menu", async () => {
  // jsdom tidak bisa membuat alamat pratinjau untuk File
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:pratinjau");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  await bukaAdmin("/admin/menu");
  fireEvent.click(await screen.findByRole("button", { name: "Ubah Ayam" }));
  const form = await screen.findByRole("dialog");
  const file = new File(["isi"], "ayam.jpg", { type: "image/jpeg" });
  fireEvent.change(within(form).getByLabelText(/Foto menu/), { target: { files: [file] } });
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));

  await waitFor(() => expect(permintaan(catatan, "PATCH", "/admin/menu/3")[0]?.isi).toEqual({ id_image: FOTO_ID }));
  expect(permintaan(catatan, "POST", "/admin/images")[0].isi.type).toBe("image/webp");
  // harga & status tidak diubah, jadi tidak perlu PUT
  expect(permintaan(catatan, "PUT", "/admin/menu/3/stores/cabang-cervino")).toEqual([]);
});

test("lepas dari cabang dan hapus menu harus dikonfirmasi", async () => {
  await bukaAdmin("/admin/menu");
  fireEvent.click(await screen.findByRole("button", { name: "Ubah Lele" }));
  let form = await screen.findByRole("dialog");
  fireEvent.click(within(form).getByRole("button", { name: "Lepas dari cabang ini" }));
  expect(permintaan(catatan, "DELETE", "/admin/menu/5/stores/cabang-cervino")).toEqual([]);
  fireEvent.click(within(form).getByRole("button", { name: "Ya, lepas" }));
  await waitFor(() => expect(permintaan(catatan, "DELETE", "/admin/menu/5/stores/cabang-cervino")).toHaveLength(1));

  fireEvent.click(await screen.findByRole("button", { name: "Ubah Ayam" }));
  form = await screen.findByRole("dialog");
  fireEvent.click(within(form).getByRole("button", { name: "Hapus dari semua cabang" }));
  expect(within(form).getByText(/hilang dari semua cabang/)).toBeTruthy();
  fireEvent.click(within(form).getByRole("button", { name: "Ya, hapus" }));
  await waitFor(() => expect(permintaan(catatan, "DELETE", "/admin/menu/3")).toHaveLength(1));
});

test("menu yang belum dijual cabang ini bisa dipasang dengan harganya", async () => {
  await bukaAdmin("/admin/menu");
  fireEvent.click(await screen.findByRole("button", { name: "Pasang Pete" }));
  const form = await screen.findByRole("dialog");
  fireEvent.change(within(form).getByLabelText(/Harga di Cervino/), { target: { value: "10000" } });
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));
  await waitFor(() => expect(permintaan(catatan, "PUT", "/admin/menu/16/stores/cabang-cervino")[0]?.isi).toEqual({ price: 10000, available: true }));
});

test("cabang tanpa menu bisa menyalin menu dari cabang lain", async () => {
  menu["cabang-cervino"] = { items: [], others: [item("3", "Ayam", "Lauk"), item("5", "Lele", "Lauk")] };
  await bukaAdmin("/admin/menu");
  expect(await screen.findByText("Cervino belum punya menu")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Salin dari cabang"), { target: { value: "cabang-rusun" } });
  fireEvent.click(screen.getByRole("button", { name: "Salin menu" }));
  await waitFor(() => expect(permintaan(catatan, "POST", "/admin/menu/copy")[0]?.isi).toEqual({ from: "cabang-rusun", to: "cabang-cervino" }));
});

test("tab kategori menyaring daftar menu cabang", async () => {
  await bukaAdmin("/admin/menu");
  await screen.findByText("Rp 15.000");
  fireEvent.click(screen.getByRole("button", { name: /Minuman/ }));
  expect(screen.getByText("Es Teh")).toBeTruthy();
  expect(screen.queryByText("Ayam")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Semua/ }));
  expect(screen.getByText("Ayam")).toBeTruthy();
});
