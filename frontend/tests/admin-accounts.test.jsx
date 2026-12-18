import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { bukaAdmin, gagal, pasangApi, permintaan } from "./helpers/admin";

// Mengecilkan foto butuh canvas sungguhan; di tes cukup dianggap sudah jadi WebP.
vi.mock("../src/utils/imageUpload", () => ({
  shrinkImage: vi.fn(async () => new Blob(["foto"], { type: "image/webp" })),
}));

const FOTO_ID = "7b0f1c3e-2a4d-4c8e-9f1a-5d6e7f8a9b0c";
const GOFOOD = "https://gofood.co.id/jakarta/restaurant/sambal-joelid-rusun-1a2b";

afterEach(() => vi.restoreAllMocks());

let cabang;
let pic;
let catatan;

beforeEach(() => {
  cabang = [
    { id_store: "cabang-cervino", nama_cabang: "Cervino", alamat: "Jl. Tebet Raya No. 1", maps_url: null, jumlah_pic: 1 },
    { id_store: "cabang-rusun", nama_cabang: "Rusun", alamat: "Rusun Tebet Blok B", maps_url: "https://maps.app.goo.gl/abc", jumlah_pic: 0 },
  ];
  pic = [
    {
      id_user: "11111111-1111-4111-8111-111111111111", nama_lengkap: "Sari Wulandari", email: "sari@example.com",
      no_whatsapp: "081234567890", id_store: "cabang-cervino", nama_cabang: "Cervino", status: "active",
    },
    {
      id_user: "22222222-2222-4222-8222-222222222222", nama_lengkap: "Joko Prasetyo", email: "joko@example.com",
      no_whatsapp: "081298765432", id_store: null, nama_cabang: null, status: "inactive",
    },
  ];
  catatan = pasangApi(({ method, path, isi }) => {
    if (path === "/admin/branches" && method === "GET") return cabang;
    if (path === "/admin/branches" && method === "POST") {
      const baru = { id_store: "cabang-kalibata", jumlah_pic: 0, ...isi };
      cabang.push(baru);
      return baru;
    }
    const toko = cabang.find(({ id_store }) => path === `/admin/branches/${id_store}`);
    if (toko && method === "PATCH") return Object.assign(toko, isi, isi.id_image ? { image_url: `/api/v1/images/${isi.id_image}` } : {});
    if (toko && method === "DELETE") {
      if (toko.jumlah_pic) return gagal(409, "Pindahkan atau hapus PIC cabang ini dulu.");
      cabang = cabang.filter((item) => item !== toko);
      // Rusun dianggap sudah punya laporan, jadi hanya disembunyikan
      return { hidden: toko.id_store === "cabang-rusun" };
    }
    if (path === "/admin/images") return { id_image: FOTO_ID, url: `/api/v1/images/${FOTO_ID}` };
    if (path === "/admin/pics" && method === "GET") return pic;
    if (path === "/admin/pics" && method === "POST") {
      if (pic.some(({ email }) => email === isi.email)) return gagal(409, "Email ini sudah dipakai akun lain.");
      const baru = { id_user: "33333333-3333-4333-8333-333333333333", status: "active", nama_cabang: "Rusun", ...isi };
      delete baru.password;
      pic.push(baru);
      return baru;
    }
    const orang = pic.find(({ id_user }) => path.startsWith(`/admin/pics/${id_user}`));
    if (orang && path.endsWith("/password")) return null;
    if (orang && method === "DELETE") {
      pic = pic.filter((akun) => akun !== orang);
      return null;
    }
    if (orang && method === "PATCH") {
      Object.assign(orang, isi, isi.id_store !== undefined
        ? { nama_cabang: cabang.find(({ id_store }) => id_store === isi.id_store)?.nama_cabang ?? null }
        : {});
      return orang;
    }
    if (path === "/admin/dashboard") return { branches: [{ id: "cabang-cervino", status: "submitted" }] };
    return undefined;
  });
});

const barisPic = (nama) => screen.getByText(nama).closest("tr");

async function bukaTabPic() {
  await bukaAdmin("/admin/accounts");
  fireEvent.click(await screen.findByRole("button", { name: /Akun PIC/ }));
  return screen.findByRole("table");
}

test("ringkasan akun dan kartu cabang memakai data server", async () => {
  await bukaAdmin("/admin/accounts");
  const total = (await screen.findByRole("heading", { name: "Total PIC" })).closest("section");
  await waitFor(() => expect(within(total).getByText("2")).toBeTruthy());
  expect(within(screen.getByRole("heading", { name: "Nonaktif" }).closest("section")).getByText("1")).toBeTruthy();

  const rusun = screen.getByRole("heading", { name: "Rusun", level: 3 }).closest("article");
  expect(within(rusun).getByText("Rusun Tebet Blok B")).toBeTruthy();
  expect(within(rusun).getByText(/Belum ada PIC/)).toBeTruthy();
  const cervino = screen.getByRole("heading", { name: "Cervino", level: 3 }).closest("article");
  expect(within(cervino).getByText("Terkirim")).toBeTruthy();
  expect(within(cervino).getByText(/Sudah ada PIC/)).toBeTruthy();
});

test("cabang baru dicek dulu sebelum dikirim", async () => {
  await bukaAdmin("/admin/accounts");
  fireEvent.click(await screen.findByRole("button", { name: "Tambah Cabang" }));
  const form = await screen.findByRole("dialog");
  fireEvent.change(within(form).getByLabelText(/Nama cabang/), { target: { value: "Kalibata" } });
  fireEvent.change(within(form).getByLabelText(/Alamat/), { target: { value: "Jl. Kalibata Raya 5" } });
  fireEvent.change(within(form).getByLabelText(/Link Google Maps/), { target: { value: "https://contoh.com/peta" } });
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));
  expect(await within(form).findByText(/Link Google Maps harus diawali/)).toBeTruthy();
  expect(permintaan(catatan, "POST", "/admin/branches")).toEqual([]);

  fireEvent.change(within(form).getByLabelText(/Link Google Maps/), { target: { value: "" } });
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));
  expect(await screen.findByRole("heading", { name: "Kalibata", level: 3 })).toBeTruthy();
  expect(permintaan(catatan, "POST", "/admin/branches")[0].isi).toEqual({
    nama_cabang: "Kalibata", alamat: "Jl. Kalibata Raya 5", maps_url: null, gofood_url: null, id_image: null,
  });
});

test("admin bisa menambah akun PIC dengan pesan salah yang sama dengan server", async () => {
  await bukaTabPic();
  fireEvent.click(screen.getByRole("button", { name: "Tambah PIC" }));
  const form = await screen.findByRole("dialog");
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));
  expect(await within(form).findByText("Nama lengkap wajib diisi.")).toBeTruthy();
  expect(within(form).getByText("Nomor WhatsApp wajib diisi.")).toBeTruthy();

  fireEvent.change(within(form).getByLabelText(/Nama lengkap/), { target: { value: "Rina Amalia" } });
  fireEvent.change(within(form).getByLabelText(/Email/), { target: { value: "rina@example.com" } });
  fireEvent.change(within(form).getByLabelText(/Nomor WhatsApp/), { target: { value: "0812" } });
  fireEvent.change(within(form).getByLabelText(/Cabang/), { target: { value: "cabang-rusun" } });
  fireEvent.change(within(form).getByLabelText(/Kata sandi sementara/), { target: { value: "rahasia123" } });
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));
  expect(await within(form).findByText("Nomor WhatsApp harus diawali 08 (10-14 digit).")).toBeTruthy();

  fireEvent.change(within(form).getByLabelText(/Nomor WhatsApp/), { target: { value: "081355556666" } });
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));
  expect(await screen.findByText("Rina Amalia")).toBeTruthy();
  expect(permintaan(catatan, "POST", "/admin/pics")[0].isi).toEqual({
    nama_lengkap: "Rina Amalia", email: "rina@example.com", no_whatsapp: "081355556666", id_store: "cabang-rusun", password: "rahasia123",
  });
  expect(await screen.findByText(/Akun Rina Amalia dibuat/)).toBeTruthy();
});

test("cabang PIC bisa dipindah langsung dari tabel", async () => {
  await bukaTabPic();
  fireEvent.change(within(barisPic("Sari Wulandari")).getByLabelText(/Cabang Sari Wulandari/), { target: { value: "cabang-rusun" } });
  await waitFor(() => expect(permintaan(catatan, "PATCH", `/admin/pics/${pic[0].id_user}`)[0].isi).toEqual({ id_store: "cabang-rusun" }));
  expect(await screen.findByText(/Sari Wulandari sekarang di Rusun/)).toBeTruthy();
});

test("detail PIC bisa mengganti kata sandi dan menonaktifkan akun", async () => {
  await bukaTabPic();
  fireEvent.click(within(barisPic("Sari Wulandari")).getByRole("button", { name: /Lihat/ }));
  const detail = await screen.findByRole("dialog");

  fireEvent.change(within(detail).getByLabelText(/Kata sandi baru/), { target: { value: "pendek" } });
  fireEvent.click(within(detail).getByRole("button", { name: "Ganti kata sandi" }));
  expect(await within(detail).findByText("Kata sandi minimal 8 karakter.")).toBeTruthy();
  fireEvent.change(within(detail).getByLabelText(/Kata sandi baru/), { target: { value: "sandibaru123" } });
  fireEvent.click(within(detail).getByRole("button", { name: "Ganti kata sandi" }));
  await waitFor(() => expect(permintaan(catatan, "POST", `/admin/pics/${pic[0].id_user}/password`)[0].isi).toEqual({ password: "sandibaru123" }));

  fireEvent.click(within(detail).getByRole("button", { name: "Nonaktifkan akun" }));
  await waitFor(() => expect(permintaan(catatan, "PATCH", `/admin/pics/${pic[0].id_user}`)[0].isi).toEqual({ status: "inactive" }));
  expect(await within(detail).findByRole("button", { name: "Aktifkan lagi" })).toBeTruthy();
});

const pilihan = (select) => [...select.options].map((option) => [option.textContent, option.disabled]);

test("form tambah PIC cuma menawarkan cabang yang belum punya PIC", async () => {
  await bukaTabPic();
  fireEvent.click(screen.getByRole("button", { name: "Tambah PIC" }));
  const form = await screen.findByRole("dialog");
  expect(pilihan(within(form).getByLabelText(/Cabang/))).toEqual([["Belum ditentukan", false], ["Rusun", false]]);
});

test("cabang yang sudah punya PIC lain tidak bisa dipilih saat memindah PIC", async () => {
  await bukaTabPic();
  expect(pilihan(within(barisPic("Joko Prasetyo")).getByLabelText(/Cabang Joko/))).toEqual([
    ["Belum ditentukan", false], ["Cervino (sudah ada PIC)", true], ["Rusun", false],
  ]);
  // cabang milik Sari sendiri tetap bisa dipilih
  expect(pilihan(within(barisPic("Sari Wulandari")).getByLabelText(/Cabang Sari/))).toEqual([
    ["Belum ditentukan", false], ["Cervino", false], ["Rusun", false],
  ]);
});

test("akun PIC bisa dihapus setelah dikonfirmasi", async () => {
  await bukaTabPic();
  fireEvent.click(within(barisPic("Sari Wulandari")).getByRole("button", { name: /Lihat/ }));
  const detail = await screen.findByRole("dialog");

  fireEvent.click(within(detail).getByRole("button", { name: "Hapus akun" }));
  expect(within(detail).getByText(/Laporan yang sudah dikirim tetap tersimpan/)).toBeTruthy();
  expect(permintaan(catatan, "DELETE", `/admin/pics/${pic[0].id_user}`)).toEqual([]);

  fireEvent.click(within(detail).getByRole("button", { name: "Ya, hapus akun" }));
  expect(await screen.findByText("Akun Sari Wulandari dihapus.")).toBeTruthy();
  expect(permintaan(catatan, "DELETE", `/admin/pics/11111111-1111-4111-8111-111111111111`)).toHaveLength(1);
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByText("Sari Wulandari")).toBeNull();
});

test("cabang bisa diberi foto dan link GoFood", async () => {
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:pratinjau");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  await bukaAdmin("/admin/accounts");
  fireEvent.click(await screen.findByRole("button", { name: "Ubah Rusun" }));
  const form = await screen.findByRole("dialog");

  fireEvent.change(within(form).getByLabelText(/Link GoFood/), { target: { value: "http://gofood.co.id/jakarta" } });
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));
  expect(await within(form).findByText(/Link GoFood harus diawali https:\/\/gofood.co.id/)).toBeTruthy();
  expect(permintaan(catatan, "PATCH", "/admin/branches/cabang-rusun")).toEqual([]);

  fireEvent.change(within(form).getByLabelText(/Link GoFood/), { target: { value: GOFOOD } });
  fireEvent.change(within(form).getByLabelText(/Foto cabang/), { target: { files: [new File(["isi"], "rusun.jpg", { type: "image/jpeg" })] } });
  fireEvent.click(within(form).getByRole("button", { name: "Simpan" }));

  await waitFor(() => expect(permintaan(catatan, "PATCH", "/admin/branches/cabang-rusun")[0]?.isi).toEqual({
    nama_cabang: "Rusun", alamat: "Rusun Tebet Blok B", maps_url: "https://maps.app.goo.gl/abc", gofood_url: GOFOOD, id_image: FOTO_ID,
  }));
  expect(permintaan(catatan, "POST", "/admin/images")[0].isi.type).toBe("image/webp");
  const rusun = (await screen.findByText("Cabang Rusun diperbarui.")) && screen.getByRole("heading", { name: "Rusun", level: 3 }).closest("article");
  expect(within(rusun).getByText("Link GoFood terpasang")).toBeTruthy();
  expect(rusun.querySelector("img").getAttribute("src")).toBe(`/api/v1/images/${FOTO_ID}`);
});

test("cabang yang masih punya PIC tidak bisa dihapus", async () => {
  await bukaAdmin("/admin/accounts");
  fireEvent.click(await screen.findByRole("button", { name: "Ubah Cervino" }));
  const form = await screen.findByRole("dialog");
  expect(within(form).getByRole("button", { name: "Hapus cabang" }).disabled).toBe(true);
  expect(within(form).getByText(/Hapus atau pindahkan PIC cabang ini dulu/)).toBeTruthy();
});

test("hapus cabang harus dikonfirmasi dan pesannya mengikuti jawaban server", async () => {
  await bukaAdmin("/admin/accounts");
  fireEvent.click(await screen.findByRole("button", { name: "Ubah Rusun" }));
  const form = await screen.findByRole("dialog");
  fireEvent.click(within(form).getByRole("button", { name: "Hapus cabang" }));
  expect(within(form).getByText(/laporannya tetap tersimpan/)).toBeTruthy();
  expect(permintaan(catatan, "DELETE", "/admin/branches/cabang-rusun")).toEqual([]);

  fireEvent.click(within(form).getByRole("button", { name: "Ya, hapus cabang" }));
  expect(await screen.findByText("Cabang Rusun disembunyikan. Laporan lamanya tetap tersimpan.")).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Rusun", level: 3 })).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
});
