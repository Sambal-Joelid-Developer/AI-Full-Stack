import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import router from "../src/routes/Router";
import { pasangServer, tunggu } from "./helpers/server";
import { loginAs } from "./helpers/session";

const isi = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const masuk = () => loginAs("pic_cabang", { id_user: "u-1", id_store: "cabang-tebet", nama_cabang: "PSPT" });
const klik = (name) => fireEvent.click(screen.getByRole("button", { name }));
const judul = (name) => screen.findByRole("heading", { level: 1, name });
const menu = () => screen.getByRole("navigation", { name: "Tahapan laporan" });
const pindahKe = (name) => fireEvent.click(within(menu()).getByRole("link", { name }));
const barisStok = (nama) => screen.getByLabelText(`Stok akhir ${nama}`).closest("tr");

async function bukaLaporan(path = "/pic/dashboard") {
  await act(() => router.navigate(path));
  return render(<RouterProvider router={router} />);
}

async function isiBukaToko() {
  await screen.findByLabelText("Stok awal Lele");
  isi("Stok awal Lele", "50");
  isi("Stok awal Ayam", "30");
  isi("Stok awal Bandeng", "15");
  isi("Stok awal Beras", "10");
  klik(/Lanjut ke Kiriman/);
  await judul("Kiriman Bahan Baku");
}

function isiStokAkhir({ lele }) {
  isi("Stok akhir Lele", lele);
  isi("Stok akhir Ayam", "30");
  isi("Stok akhir Bandeng", "15");
  isi("Stok akhir Beras", "8");
}

// Isi Buka Toko sampai terkirim tanpa kiriman dan pesanan. Stok akhir Lele jadi 50.
async function kirimLaporan() {
  await isiBukaToko();
  fireEvent.click(screen.getByRole("checkbox", { name: /tidak ada kiriman/ }));
  klik(/Lanjut ke Closing/);
  await judul("Closing");
  isiStokAkhir({ lele: "50" });
  klik(/Lanjut ke Kirim Laporan/);
  await judul("Kirim Laporan Harian");
  fireEvent.click(screen.getByRole("checkbox"));
  klik(/Kirim Laporan ke Admin Pusat/);
  await screen.findByText(/Laporan terkirim ke Admin Pusat/);
}

afterEach(() => vi.useRealTimers());

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-15T10:00:00+07:00") });
  masuk();
  pasangServer();
});

test("laporan bisa diisi dari Buka Toko sampai terkirim", async () => {
  await bukaLaporan();
  expect(await screen.findByText("PSPT")).toBeTruthy();
  await isiBukaToko();

  fireEvent.change(screen.getByLabelText("Bahan"), { target: { value: "lele" } });
  isi("Jumlah", "20");
  klik("Tambah");
  klik(/Lanjut ke Closing/);
  await judul("Closing");

  klik(/Tambah pesanan manual/);
  isi("Nama pelanggan", "Bima");
  klik("Tambah menu lain");
  isi("Cari menu untuk ditambahkan", "Lele");
  fireEvent.click(await screen.findByRole("button", { name: "Tambah “Lele”" }));
  isi("Jumlah Lele", "5");
  isi("Total pembayaran", "75000");
  klik("Simpan pesanan");
  isiStokAkhir({ lele: "65" });
  expect(within(barisStok("Lele")).getAllByRole("cell").slice(1, 5).map((cell) => cell.textContent))
    .toEqual(["50", "+20", "5", "65 ekor"]);
  isi("Jumlah pesanan GoFood", "4");
  isi("Penjualan GoFood", "150000");
  klik(/Lanjut ke Kirim Laporan/);
  await judul("Kirim Laporan Harian");

  expect(screen.getByText(/^Rp\s75\.000$/)).toBeTruthy();
  expect(screen.getByText(/^Rp\s150\.000$/)).toBeTruthy();
  fireEvent.click(screen.getByRole("checkbox"));
  klik(/Kirim Laporan ke Admin Pusat/);
  await screen.findByText(/Laporan terkirim ke Admin Pusat/);

  await act(() => router.navigate("/pic/closing"));
  await judul("Closing");
  expect(screen.getByLabelText("Stok akhir Lele").matches(":disabled")).toBe(true);
  isi("Stok akhir Lele", "1");
  expect(screen.getByLabelText("Stok akhir Lele").value).toBe("65");
});

test("laporan yang belum lengkap tidak bisa dikirim", async () => {
  await bukaLaporan("/pic/report");
  fireEvent.click(await screen.findByRole("checkbox"));

  expect(screen.getByText(/Stok awal Lele, Ayam, Bandeng, dan Beras belum diisi/)).toBeTruthy();
  expect(screen.getAllByLabelText("Belum lengkap")).toHaveLength(3);
  expect(screen.getByRole("button", { name: /Kirim Laporan ke Admin Pusat/ }).disabled).toBe(true);
});

test("laporan baru tidak berisi angka contoh", async () => {
  await bukaLaporan("/pic/closing");
  await screen.findByLabelText("Stok akhir Lele");

  expect(screen.getByText(/Belum ada pesanan/)).toBeTruthy();
  expect(within(barisStok("Lele")).getAllByRole("cell")[1].textContent).toBe("—");
  expect(screen.queryByText("Bima")).toBeNull();
});

test("Closing menjelaskan apa yang belum diisi sebelum lanjut", async () => {
  await bukaLaporan();
  await isiBukaToko();
  fireEvent.click(screen.getByRole("checkbox", { name: /tidak ada kiriman/ }));
  klik(/Lanjut ke Closing/);
  await judul("Closing");

  isiStokAkhir({ lele: "48" });
  klik(/Lanjut ke Kirim Laporan/);
  expect((await screen.findByRole("alert")).textContent).toMatch(/selisih Lele/i);

  fireEvent.change(screen.getByPlaceholderText(/alasan selisih/), { target: { value: "2 ekor rusak" } });
  klik(/Lanjut ke Kirim Laporan/);
  await judul("Kirim Laporan Harian");
});

test("isian tidak hilang setelah halaman dimuat ulang", async () => {
  const { unmount } = await bukaLaporan();
  await screen.findByLabelText("Stok awal Lele");
  isi("Jam toko dibuka", "09:15");
  isi("Petugas yang jaga", "Sari");
  await isiBukaToko();
  fireEvent.click(screen.getByRole("checkbox", { name: /tidak ada kiriman/ }));
  klik(/Lanjut ke Closing/);
  await judul("Closing");
  unmount();

  await bukaLaporan("/pic/kiriman");
  expect((await screen.findByRole("checkbox", { name: /tidak ada kiriman/ })).checked).toBe(true);
  pindahKe(/Buka Toko/);
  expect((await screen.findByLabelText("Jam toko dibuka")).value).toBe("09:15");
  expect(screen.getByLabelText("Petugas yang jaga").value).toBe("Sari");
  expect(screen.getByLabelText("Stok awal Lele").value).toBe("50");
});

test("semua langkah di menu samping bisa diklik", async () => {
  await bukaLaporan();
  for (const [nama, heading] of [
    [/Kiriman/, "Kiriman Bahan Baku"],
    [/Closing/, "Closing"],
    [/Kirim Laporan/, "Kirim Laporan Harian"],
    [/Buka Toko/, "Buka Toko"],
  ]) {
    pindahKe(nama);
    await judul(heading);
  }
});

test("langkah berikutnya dibuka dari atas halaman", async () => {
  await bukaLaporan();
  await isiBukaToko();
  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0);
});

test("tanggal lain tetap bisa dibuka setelah laporan terkunci", async () => {
  await bukaLaporan();
  await kirimLaporan();
  pindahKe(/Buka Toko/);
  await judul("Buka Toko");

  expect(screen.getByLabelText("Tanggal operasional").matches(":disabled")).toBe(false);
  isi("Tanggal operasional", "2026-12-14");
  expect(await screen.findByText("LAPORAN SENIN, 14 DES 2026")).toBeTruthy();
  expect((await screen.findByLabelText("Stok awal Lele")).matches(":disabled")).toBe(false);

  klik(/Buka laporan hari ini/);
  expect(await screen.findByText("LAPORAN SELASA, 15 DES 2026")).toBeTruthy();
  expect((await screen.findByLabelText("Stok awal Lele")).value).toBe("50");
});

test("tanggal di luar rentang tidak membuka laporan", async () => {
  await bukaLaporan();
  await screen.findByLabelText("Stok awal Lele");
  isi("Tanggal operasional", "2026-12-16");
  fireEvent.blur(screen.getByLabelText("Tanggal operasional"));
  expect(screen.getByLabelText("Tanggal operasional").value).toBe("2026-12-15");
});

test("sisa kemarin diambil dari stok akhir Closing kemarin", async () => {
  const { unmount } = await bukaLaporan();
  await kirimLaporan();
  unmount();

  vi.setSystemTime(new Date("2026-12-16T09:00:00+07:00"));
  masuk();
  await bukaLaporan();
  const lele = (await screen.findByLabelText("Stok awal Lele")).closest("tr");
  expect(within(lele).getByText("50 ekor")).toBeTruthy();

  await act(async () => {
    isi("Stok awal Lele", "48");
    isi("Stok awal Ayam", "30");
    isi("Stok awal Bandeng", "15");
    isi("Stok awal Beras", "8");
  });
  klik(/Lanjut ke Kiriman/);
  expect((await screen.findByRole("alert")).textContent).toMatch(/catatan.*Lele/);
});

test("tab yang dibiarkan terbuka sampai besok diberi tanda", async () => {
  await bukaLaporan();
  await screen.findByLabelText("Stok awal Lele");
  expect(screen.queryByText(/bukan laporan hari ini/)).toBeNull();

  vi.setSystemTime(new Date("2026-12-16T09:00:00+07:00"));
  fireEvent(document, new Event("visibilitychange"));
  expect(await screen.findByText(/bukan laporan hari ini/)).toBeTruthy();
});

test("pesanan tanpa nama atau tanpa total tidak disimpan dan diberi tahu alasannya", async () => {
  await bukaLaporan("/pic/closing");
  fireEvent.click(await screen.findByRole("button", { name: /Tambah pesanan manual/ }));
  isi("Nama pelanggan", "   ");
  isi("Total pembayaran", "15000");
  klik("Simpan pesanan");
  expect((await screen.findByRole("alert")).textContent).toBe("Nama pelanggan belum diisi.");

  isi("Nama pelanggan", "Bima");
  isi("Total pembayaran", "");
  klik("Simpan pesanan");
  expect(screen.getByRole("alert").textContent).toBe("Total pembayaran belum diisi.");
  expect(screen.getByText(/Belum ada pesanan/)).toBeTruthy();

  isi("Total pembayaran", "15000");
  klik("Simpan pesanan");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("cell", { name: "Bima" })).toBeTruthy();
});

const MENU = [
  { id: 1, name: "Nasi Putih", category: "Nasi", price: 5000 }, { id: 3, name: "Lele", category: "Lauk", price: 15000 },
  { id: 4, name: "Ayam", category: "Lauk", price: 20000 }, { id: 5, name: "Bandeng Presto", category: "Lauk", price: 18000 },
];

test("membuka Buka Toko saja tidak membuat laporan kosong di server", async () => {
  const server = pasangServer({}, { menu: MENU });
  await bukaLaporan("/pic/dashboard");
  await screen.findByLabelText("Stok awal Nasi Putih");
  await act(() => tunggu(1300));
  expect(server.catatan).toEqual([]);

  isi("Stok awal Lele", "50");
  await waitFor(() => expect(server.catatan).toHaveLength(1), { timeout: 3000 });
  expect(server.catatan[0].closing.stocks.map(({ id }) => id)).toEqual(["menu-3", "menu-4", "menu-5", "menu-1"]);
});

test("total pesanan yang sudah diketik tidak hilang saat daftar menu selesai dimuat", async () => {
  const server = pasangServer({}, { menu: MENU });
  server.jeda.menu = 150;
  await bukaLaporan("/pic/closing");
  fireEvent.click(await screen.findByRole("button", { name: /Tambah pesanan manual/ }));
  isi("Total pembayaran", "25000");
  await screen.findByLabelText("Jumlah Nasi Putih");
  expect(screen.getByLabelText("Total pembayaran").value).toBe("25.000");
});
