import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { getOperationalDate, shiftDate } from "../src/utils/reportDate";
import { bukaAdmin, pasangApi, permintaan } from "./helpers/admin";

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

let catatan;

beforeEach(() => {
  catatan = pasangApi(({ path, query }) => {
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
