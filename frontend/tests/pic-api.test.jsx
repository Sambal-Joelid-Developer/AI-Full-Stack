import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RouterProvider } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import { contohLaporan } from "./helpers/report";
import { loginAs } from "./helpers/session";

// Mode database. Harus diatur sebelum halaman di-import.
vi.stubEnv("VITE_CLOSING_USE_MOCK", "false");
vi.stubEnv("VITE_API_URL", "/api/v1");
const { default: router } = await import("../src/routes/Router");
const { getOperationalDate, shiftDate } = await import("../src/features/pic/utils/reportDate");

const HARI_INI = getOperationalDate();
const KEMARIN = shiftDate(HARI_INI, -1);
const JAM_SIMPAN = "2026-12-15T03:20:00.000Z";

const tunggu = (ms) => new Promise((selesai) => { setTimeout(selesai, ms); });

// Tiruan kecil API laporan. Aturan aslinya dites di backend/tests/reports.test.js.
function pasangServer(laporan = {}) {
  const server = { laporan, perlu_revisi: [], catatan: [], jawaban: null, jeda: {} };
  const balas = (status, data, message) => ({ ok: status < 400, status, json: async () => ({ data, message }) });

  vi.stubGlobal("fetch", async (url, { method, body, signal }) => {
    const isi = body && JSON.parse(body);
    const tanggal = new URL(url, "http://tes").searchParams.get("date");
    if (method !== "GET") server.catatan.push({ method, path: url.replace("/api/v1", ""), ...isi });
    await tunggu(server.jeda[tanggal] ?? 5);
    signal?.throwIfAborted();

    if (server.jawaban) return server.jawaban(balas);
    if (method === "GET") {
      const ada = server.laporan[tanggal];
      return balas(200, {
        id_report: null, status: "not_started", versi: null, closing: null, ...ada,
        sisa_kemarin: {}, perlu_revisi: server.perlu_revisi,
      });
    }
    if (url.endsWith("/opening")) {
      if (server.laporan[isi.tanggal]) return balas(409, null, "Sudah dibuat dari perangkat lain.");
      server.laporan[isi.tanggal] = {
        id_report: `id-${isi.tanggal}`, versi: 1, status: "in_progress", closing: isi.closing, updated_at: JAM_SIMPAN,
      };
      return balas(201, server.laporan[isi.tanggal]);
    }

    const tersimpan = Object.values(server.laporan).find(({ id_report }) => url.includes(id_report));
    if (tersimpan.versi !== isi.versi) return balas(409, null, "Baru diubah dari perangkat lain.");
    Object.assign(tersimpan, { versi: tersimpan.versi + 1, updated_at: JAM_SIMPAN }, isi.closing
      ? { closing: isi.closing }
      : { status: "submitted", submitted_at: "2026-12-15T14:05:00.000Z" });
    return balas(200, tersimpan);
  });

  return server;
}

const laporanTersimpan = (tanggal, tambahan = {}) => ({
  [tanggal]: { id_report: `id-${tanggal}`, versi: 1, status: "in_progress", closing: contohLaporan(), ...tambahan },
});
const isi = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const klik = (name) => fireEvent.click(screen.getByRole("button", { name }));

async function buka(path = "/pic/dashboard") {
  await act(() => router.navigate(path));
  render(<RouterProvider router={router} />);
}

beforeEach(() => loginAs("pic_cabang", { id_user: "u-1", id_store: "cabang-tebet", nama_cabang: "PSPT" }));

test("isian tersimpan sendiri, laporan cuma dibuat sekali lalu diperbarui", async () => {
  const server = pasangServer();
  await buka();
  await screen.findByLabelText("Stok awal Lele");
  isi("Stok awal Lele", "50");
  await waitFor(() => expect(server.catatan).toHaveLength(1), { timeout: 2000 });
  // Diketik saat simpanan pertama masih berjalan.
  isi("Stok awal Ayam", "30");
  await screen.findByText("Tersimpan otomatis · 10.20", {}, { timeout: 2500 });
  isi("Stok awal Beras", "10");
  klik(/Simpan draf/);
  await waitFor(() => expect(server.laporan[HARI_INI].versi).toBe(3));

  expect(server.catatan.map(({ method, versi }) => [method, versi])).toEqual([
    ["POST", undefined], ["PATCH", 1], ["PATCH", 2],
  ]);
  expect(server.laporan[HARI_INI].closing.stocks.map(({ initial }) => initial)).toEqual(["50", "30", "", "10"]);
});

test("pindah langkah menunggu simpanan yang masih berjalan", async () => {
  const server = pasangServer();
  await buka();
  await screen.findByLabelText("Stok awal Lele");
  for (const nama of ["Lele", "Ayam", "Bandeng", "Beras"]) isi(`Stok awal ${nama}`, "10");
  klik(/Simpan draf/);
  isi("Stok awal Lele", "12");
  klik(/Lanjut ke Kiriman/);

  await screen.findByRole("heading", { level: 1, name: "Kiriman Bahan Baku" });
  expect(server.catatan.map(({ method }) => method)).toEqual(["POST", "PATCH"]);
  expect(server.laporan[HARI_INI].closing.stocks[0].initial).toBe("12");
});

test("gagal menyimpan ditampilkan dan bisa dicoba lagi tanpa kehilangan isian", async () => {
  const server = pasangServer();
  await buka();
  await screen.findByLabelText("Stok awal Lele");
  server.jawaban = () => { throw new TypeError("Failed to fetch"); };
  isi("Stok awal Lele", "50");
  klik(/Simpan draf/);

  const pesan = await screen.findByRole("alert");
  expect(pesan.textContent).toMatch(/belum tersimpan.*koneksi/i);
  expect(screen.getByLabelText("Stok awal Lele").value).toBe("50");

  server.jawaban = null;
  klik("Coba lagi");
  await screen.findByText(/Tersimpan otomatis ·/);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(server.laporan[HARI_INI].closing.stocks[0].initial).toBe("50");
});

test("tidak pindah langkah kalau isian gagal tersimpan", async () => {
  const server = pasangServer(laporanTersimpan(HARI_INI));
  await buka();
  await screen.findByLabelText("Stok awal Lele");
  server.jawaban = (balas) => balas(500, null, "Terjadi kesalahan pada server.");
  isi("Stok awal Lele", "51");
  klik(/Lanjut ke Kiriman/);

  expect((await screen.findByRole("alert")).textContent).toMatch(/Terjadi kesalahan pada server/);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Buka Toko");
});

test("isian dari HP lain tidak ditimpa, PIC diminta memuat ulang", async () => {
  const server = pasangServer(laporanTersimpan(HARI_INI));
  await buka();
  await screen.findByLabelText("Stok awal Lele");
  const dariHpLain = contohLaporan();
  dariHpLain.opening.staff = "Sari dari HP lain";
  Object.assign(server.laporan[HARI_INI], { versi: 2, closing: dariHpLain });

  isi("Stok awal Lele", "99");
  klik(/Simpan draf/);
  await screen.findByRole("alert");
  expect(server.laporan[HARI_INI].closing.opening.staff).toBe("Sari dari HP lain");

  klik("Muat ulang");
  await waitFor(() => expect(screen.getByLabelText("Petugas yang jaga").value).toBe("Sari dari HP lain"));
  expect(screen.getByLabelText("Stok awal Lele").value).toBe("50");
});

test("ganti tanggal menyimpan isian ke tanggal yang benar dulu", async () => {
  const server = pasangServer();
  await buka();
  await screen.findByLabelText("Stok awal Lele");
  isi("Stok awal Lele", "50");
  isi("Tanggal operasional", KEMARIN);
  await waitFor(() => expect(screen.getByLabelText("Tanggal operasional").value).toBe(KEMARIN));
  await waitFor(() => expect(screen.getByLabelText("Stok awal Lele").value).toBe(""), { timeout: 2000 });

  isi("Stok awal Lele", "40");
  klik(/Simpan draf/);
  await waitFor(() => expect(Object.keys(server.laporan)).toHaveLength(2));
  expect(server.laporan[HARI_INI].closing.stocks[0].initial).toBe("50");
  expect(server.laporan[KEMARIN].closing.stocks[0].initial).toBe("40");
});

test("laporan terkirim ke server lalu terkunci", async () => {
  const server = pasangServer(laporanTersimpan(HARI_INI));
  await buka("/pic/report");
  fireEvent.click(await screen.findByRole("checkbox"));
  klik(/Kirim Laporan ke Admin Pusat/);

  expect(await screen.findByText("Laporan terkirim ke Admin Pusat jam 21.05.")).toBeTruthy();
  expect(server.catatan).toEqual([{ method: "POST", path: `/reports/id-${HARI_INI}/submit`, versi: 1 }]);
  expect(screen.queryByRole("checkbox")).toBeNull();
});

test("alasan server menolak kiriman ditampilkan dan bisa dicoba lagi", async () => {
  const server = pasangServer(laporanTersimpan(HARI_INI));
  await buka("/pic/report");
  fireEvent.click(await screen.findByRole("checkbox"));
  server.jawaban = (balas) => balas(422, null, "Laporan belum lengkap. Stok akhir Beras belum diisi.");
  klik(/Kirim Laporan ke Admin Pusat/);
  expect((await screen.findByRole("alert")).textContent).toMatch(/Stok akhir Beras/);

  server.jawaban = null;
  klik(/Kirim Laporan ke Admin Pusat/);
  expect(await screen.findByText(/Laporan terkirim ke Admin Pusat/)).toBeTruthy();
});

test("gagal memuat laporan bisa dicoba lagi", async () => {
  const server = pasangServer(laporanTersimpan(HARI_INI));
  server.jawaban = (balas) => balas(403, null, "Akun ini belum terhubung ke cabang. Minta Admin Pusat mengaturnya.");
  await buka();
  expect((await screen.findByRole("alert")).textContent).toMatch(/belum terhubung ke cabang/);
  expect(screen.queryByLabelText("Stok awal Lele")).toBeNull();

  server.jawaban = null;
  klik("Coba lagi");
  expect((await screen.findByLabelText("Stok awal Lele")).value).toBe("50");
});

test("permintaan revisi dari admin terlihat dan laporannya bisa diperbaiki", async () => {
  const server = pasangServer(laporanTersimpan(KEMARIN, {
    status: "needs_revision", catatan_revisi: "Nota gas belum cocok",
  }));
  server.perlu_revisi = [{ tanggal: KEMARIN, catatan: "Nota gas belum cocok" }];
  await buka();
  expect(await screen.findByText(/perlu diperbaiki: Nota gas belum cocok/)).toBeTruthy();

  klik("Buka laporannya");
  expect(await screen.findByText(/minta laporan ini diperbaiki: Nota gas belum cocok/)).toBeTruthy();
  expect(screen.getByLabelText("Stok awal Lele").matches(":disabled")).toBe(false);
});

test("kunci yang dibuka admin langsung terlihat saat PIC kembali ke halamannya", async () => {
  const server = pasangServer(laporanTersimpan(HARI_INI, { status: "submitted", submitted_at: JAM_SIMPAN }));
  const kembaliKeTab = () => fireEvent(document, new Event("visibilitychange"));
  await buka("/pic/report");
  await screen.findByText(/Laporan terkirim ke Admin Pusat/);

  // Koneksi putus saat mengecek tidak menghilangkan laporan dari layar.
  server.jawaban = () => { throw new TypeError("Failed to fetch"); };
  kembaliKeTab();
  await act(() => tunggu(30));
  expect(screen.getByText(/Laporan terkirim ke Admin Pusat/)).toBeTruthy();

  server.jawaban = null;
  Object.assign(server.laporan[HARI_INI], {
    versi: 2, status: "needs_revision", catatan_revisi: "Nota gas belum cocok",
  });
  kembaliKeTab();
  expect(await screen.findByText(/minta laporan ini diperbaiki: Nota gas belum cocok/)).toBeTruthy();
  expect(screen.getByRole("checkbox")).toBeTruthy();
});

test("pengecekan kunci yang telat tidak menghapus isian di tanggal lain", async () => {
  const server = pasangServer({
    ...laporanTersimpan(HARI_INI, { status: "submitted", submitted_at: JAM_SIMPAN }),
    ...laporanTersimpan(KEMARIN),
  });
  await buka();
  await screen.findByLabelText("Stok awal Lele");
  server.laporan[HARI_INI].status = "needs_revision";
  // Lebih lama dari jeda ganti tanggal, jadi jawabannya baru datang setelah PIC pindah.
  server.jeda[HARI_INI] = 900;
  fireEvent(document, new Event("visibilitychange"));

  isi("Tanggal operasional", KEMARIN);
  await waitFor(() => expect(screen.getByLabelText("Stok awal Lele").matches(":disabled")).toBe(false), { timeout: 2000 });
  isi("Stok awal Lele", "77");
  await act(() => tunggu(400));
  expect(screen.getByLabelText("Tanggal operasional").value).toBe(KEMARIN);
  expect(screen.getByLabelText("Stok awal Lele").value).toBe("77");
});
