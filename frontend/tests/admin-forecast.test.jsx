import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { getOperationalDate, shiftDate } from "../src/utils/reportDate";
import { bukaAdmin, gagal, pasangApi, permintaan } from "./helpers/admin";

const HARI_INI = getOperationalDate();
const CABANG = [{ id: "cabang-cervino", name: "Cervino" }, { id: "cabang-rusun", name: "Rusun" }];

const bahan = (name, unit, average, remaining, suggestion) => ({
  name, unit, average, remaining, suggestion,
  history: Array.from({ length: 14 }, (_, index) => ({ date: shiftDate(HARI_INI, index - 13), used: index % 5 ? average : null })),
  forecast: Array.from({ length: 7 }, (_, index) => ({ date: shiftDate(HARI_INI, index + 1), value: average })),
});

const SIAP = {
  branches: CABANG, branchId: "cabang-cervino", branchName: "Cervino", minimumDays: 7, availableDays: 20,
  lastReportDate: HARI_INI, ready: true,
  materials: [bahan("Lele", "ekor", 52, 16, 36), bahan("Beras", "kg", 6.4, 8, 0)],
};
const BELUM = {
  branches: CABANG, branchId: "cabang-rusun", branchName: "Rusun", minimumDays: 7, availableDays: 3,
  lastReportDate: HARI_INI, ready: false, materials: [],
};

const MODEL = {
  branchId: "cabang-cervino", branchName: "Cervino", supported: true, source: "records",
  date: "2026-11-01", from: "2026-05-01", to: "2026-10-31", totalRows: 5520, estimatedRows: 480,
  reportDays: 2, requiredDays: 28, modelVersion: "v2", usesModel: true,
  items: [
    { name: "Nasi Putih", prediction: 72.4, suggestion: 85, oftenOut: false, fromModel: true },
    { name: "Nutrisari Jeruk", prediction: 9, suggestion: 14, oftenOut: true, fromModel: true },
    ...Array.from({ length: 28 }, (_, index) => ({ name: `Menu ${index + 1}`, prediction: 5, suggestion: 6, oftenOut: false, fromModel: index > 1 })),
  ],
  summary: { text: "Nasi Putih paling banyak terpakai.", recommendations: ["Siapkan Nasi Putih lebih dulu."], byGemini: true },
};

let catatan;
let model;

beforeEach(() => {
  model = () => MODEL;
  catatan = pasangApi(({ path, query }) => {
    if (path === "/admin/forecast/model") return query.branchId === "cabang-rusun" ? { branchId: "cabang-rusun", branchName: "Rusun", supported: false } : model();
    if (path !== "/admin/forecast") return undefined;
    return query.branchId === "cabang-rusun" ? BELUM : SIAP;
  });
});

test("rekomendasi besok memakai data pemakaian dari laporan", async () => {
  await bukaAdmin("/admin/forecast");
  const tabel = await screen.findByRole("region", { name: "Rekomendasi stok besok" });
  const lele = within(tabel).getByText("Lele").closest("tr");
  expect(within(lele).getByText("16 ekor")).toBeTruthy();
  expect(within(lele).getByText("36 ekor")).toBeTruthy();
  expect(within(lele).getByText("Perlu restock")).toBeTruthy();
  expect(within(within(tabel).getByText("Beras").closest("tr")).getByText("Cukup")).toBeTruthy();
  expect(screen.queryByText(/contoh|simulasi/i)).toBeNull();
});

test("grafik bisa diganti per bahan", async () => {
  await bukaAdmin("/admin/forecast");
  await screen.findByRole("figure", { name: /Lele/ });
  fireEvent.click(screen.getByRole("button", { name: "Beras" }));
  expect(screen.getByRole("figure", { name: /Beras/ })).toBeTruthy();
});

test("saran stok bisa disalin untuk gudang", async () => {
  const tulis = vi.fn(async () => {});
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: tulis } });
  await bukaAdmin("/admin/forecast");
  fireEvent.click(await screen.findByRole("button", { name: "Salin untuk dikirim ke gudang" }));
  await waitFor(() => expect(tulis).toHaveBeenCalled());
  expect(tulis.mock.calls[0][0]).toMatch(/Cervino/);
  expect(tulis.mock.calls[0][0]).toMatch(/Lele: 36 ekor/);
  expect(tulis.mock.calls[0][0]).not.toMatch(/Beras/);
  expect(await screen.findByText(/disalin/i)).toBeTruthy();
});

test("cabang yang datanya belum cukup diberi tahu kurang berapa hari", async () => {
  await bukaAdmin("/admin/forecast");
  await screen.findByRole("region", { name: "Rekomendasi stok besok" });
  fireEvent.change(screen.getByLabelText("Cabang"), { target: { value: "cabang-rusun" } });
  expect(await screen.findByText(/Baru 3 dari 7 hari/)).toBeTruthy();
  expect(permintaan(catatan, "GET", "/admin/forecast").at(-1).query).toEqual({ branchId: "cabang-rusun" });
  expect(screen.queryByRole("region", { name: "Rekomendasi stok besok" })).toBeNull();
});

test("hasil evaluasi tim AI ditampilkan apa adanya", async () => {
  await bukaAdmin("/admin/forecast");
  const evaluasi = (await screen.findByRole("heading", { name: "Hasil uji model" })).closest("section");
  expect(within(evaluasi).getByText("5,085")).toBeTruthy();
  expect(within(evaluasi).getByText("26,4%")).toBeTruthy();
});

test("prediksi model AI tampil beserta asal datanya", async () => {
  await bukaAdmin("/admin/forecast");
  const tabel = await screen.findByRole("region", { name: "Prediksi model AI per menu" });
  const nasi = within(tabel).getByText("Nasi Putih").closest("tr");
  expect(within(nasi).getByText("72,4")).toBeTruthy();
  expect(within(nasi).getByText("85")).toBeTruthy();
  expect(within(within(tabel).getByText("Nutrisari Jeruk").closest("tr")).getByText("Sering habis")).toBeTruthy();

  const kartu = tabel.closest("section");
  expect(within(kartu).getByText(/Minggu, 1 November 2026/)).toBeTruthy();
  expect(within(kartu).getByText(/480 dari 5\.520/)).toBeTruthy();
  expect(within(kartu).getByText(/baru 2 dari 28 hari/i)).toBeTruthy();
});

test("tabel model menampilkan 10 menu dulu, sisanya lewat tombol", async () => {
  await bukaAdmin("/admin/forecast");
  const tabel = await screen.findByRole("region", { name: "Prediksi model AI per menu" });
  expect(within(tabel).getAllByRole("row")).toHaveLength(11);
  fireEvent.click(screen.getByRole("button", { name: "Tampilkan 30 menu" }));
  expect(within(tabel).getAllByRole("row")).toHaveLength(31);
});

test("ringkasan Gemini ditandai, ringkasan cadangan tidak mengaku dari AI", async () => {
  await bukaAdmin("/admin/forecast");
  expect(await screen.findByText("Nasi Putih paling banyak terpakai.")).toBeTruthy();
  expect(screen.getByText("Siapkan Nasi Putih lebih dulu.")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Ringkasan dari Gemini" })).toBeTruthy();

  model = () => ({ ...MODEL, usesModel: false, summary: { ...MODEL.summary, byGemini: false } });
  fireEvent.click(screen.getByRole("button", { name: "Hitung ulang" }));
  expect(await screen.findByRole("heading", { name: "Ringkasan otomatis" })).toBeTruthy();
  expect(screen.getByText(/modelnya sedang tidak bisa dipakai/i)).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Ringkasan dari Gemini" })).toBeNull();
});

test("layanan AI yang mati tidak mengganggu prediksi rata-rata", async () => {
  model = () => gagal(424, "Layanan AI belum menjawab.");
  await bukaAdmin("/admin/forecast");
  expect(await screen.findByText("Layanan AI belum menjawab.")).toBeTruthy();
  expect(await screen.findByRole("region", { name: "Rekomendasi stok besok" })).toBeTruthy();
});

test("cabang yang belum didukung model diberi penjelasan", async () => {
  await bukaAdmin("/admin/forecast?cabang=cabang-rusun");
  expect(await screen.findByText(/baru dilatih dengan data Cervino/)).toBeTruthy();
  expect(screen.queryByRole("region", { name: "Prediksi model AI per menu" })).toBeNull();
});
