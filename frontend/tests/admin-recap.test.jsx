import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getOperationalDate, shiftDate } from "../src/utils/reportDate";
import { bukaAdmin, pasangApi, permintaan } from "./helpers/admin";

const HARI_INI = getOperationalDate();
const AWAL_BULAN = `${HARI_INI.slice(0, 8)}01`;

const totals = (revenue, expenses) => ({
  sentReports: 2, orders: 150, ojolOrders: 30, direct: revenue - 600000, ojol: 600000, revenue, expenses, net: revenue - expenses,
});

const rekap = ({ from = AWAL_BULAN, to = HARI_INI }) => ({
  from, to, days: 3,
  branches: [{ id: "cabang-cervino", name: "Cervino" }, { id: "cabang-rusun", name: "Rusun" }],
  unfinished: 1,
  rows: [
    { branchId: "cabang-cervino", branchName: "Cervino", expectedReports: 3, ...totals(6000000, 200000), share: 0.6 },
    { branchId: "cabang-rusun", branchName: "Rusun", expectedReports: 3, ...totals(4000000, 100000), share: 0.4 },
  ],
  total: { ...totals(10000000, 300000), sentReports: 4, expectedReports: 6 },
  stocks: [{
    branchId: "cabang-cervino", branchName: "Cervino",
    materials: [{ name: "Lele", unit: "ekor", initial: 40, incoming: 60, used: 88, remaining: 12 }],
  }],
  daily: [],
});

let catatan;
let klik;
const URL_ASLI = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:rekap");
  URL.revokeObjectURL = vi.fn();
  klik = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  catatan = pasangApi(({ path, query }) => (path === "/admin/recap" ? rekap(query) : undefined));
});

afterEach(() => {
  klik.mockRestore();
  URL.createObjectURL = URL_ASLI.create;
  URL.revokeObjectURL = URL_ASLI.revoke;
});

const tabelCabang = () => screen.getByRole("region", { name: "Rekap per cabang" });

test("rekap bulan ini tampil per cabang dengan baris total", async () => {
  await bukaAdmin("/admin/recap");
  await screen.findByText("Rp 6.000.000");
  expect(permintaan(catatan, "GET", "/admin/recap")[0].query).toEqual({ from: AWAL_BULAN, to: HARI_INI });

  const cervino = within(tabelCabang()).getByText("Cervino").closest("tr");
  expect(within(cervino).getByText("2/3")).toBeTruthy();
  expect(within(cervino).getByText("60%")).toBeTruthy();
  const total = within(tabelCabang()).getByText("Total").closest("tr");
  expect(within(total).getByText("Rp 10.000.000")).toBeTruthy();
  expect(within(total).getByText("4/6")).toBeTruthy();
  expect(screen.getByText(/1 laporan belum terkirim/)).toBeTruthy();
});

test("stok per cabang ikut direkap", async () => {
  await bukaAdmin("/admin/recap");
  const stok = await screen.findByRole("region", { name: "Stok Cervino" });
  const lele = within(stok).getByText("Lele").closest("tr");
  expect(within(lele).getByText("88 ekor")).toBeTruthy();
  expect(within(lele).getByText("12 ekor")).toBeTruthy();
});

test("pilihan 7 hari terakhir mengganti rentang", async () => {
  await bukaAdmin("/admin/recap");
  await screen.findByText("Rp 6.000.000");
  fireEvent.click(screen.getByRole("button", { name: "7 hari terakhir" }));
  await waitFor(() => expect(permintaan(catatan, "GET", "/admin/recap").at(-1).query).toEqual({
    from: shiftDate(HARI_INI, -6), to: HARI_INI,
  }));
});

test("rentang terbalik ditolak sebelum dikirim", async () => {
  await bukaAdmin("/admin/recap");
  await screen.findByText("Rp 6.000.000");
  const sebelum = catatan.length;
  fireEvent.change(screen.getByLabelText("Dari tanggal"), { target: { value: shiftDate(HARI_INI, 1) } });
  expect((await screen.findByRole("alert")).textContent).toBe("Tanggal awal harus sama dengan atau sebelum tanggal akhir.");
  expect(permintaan(catatan.slice(sebelum), "GET", "/admin/recap")).toEqual([]);
});

test("Excel diunduh dengan rentang dan cabang yang sama", async () => {
  await bukaAdmin("/admin/recap");
  await screen.findByText("Rp 6.000.000");
  fireEvent.change(screen.getByLabelText("Cabang"), { target: { value: "cabang-rusun" } });
  await waitFor(() => expect(permintaan(catatan, "GET", "/admin/recap").at(-1).query.branchId).toBe("cabang-rusun"));

  fireEvent.click(screen.getByRole("button", { name: "Unduh Excel" }));
  await waitFor(() => expect(klik).toHaveBeenCalled());
  expect(permintaan(catatan, "GET", "/admin/recap/excel")[0].query).toEqual({ from: AWAL_BULAN, to: HARI_INI, branchId: "cabang-rusun" });
  expect(klik.mock.contexts[0].download).toBe(`rekap-sambal-joelid-${AWAL_BULAN}-${HARI_INI}.xlsx`);
});

test("Excel bulanan diunduh per bulan dan per cabang", async () => {
  await bukaAdmin("/admin/recap");
  const kartu = (await screen.findByRole("heading", { name: "Excel bulanan" })).closest("section");
  const bulan = within(kartu).getByLabelText("Bulan");
  expect(bulan.value).toBe(HARI_INI.slice(0, 7));
  expect(within(bulan).getAllByRole("option")).toHaveLength(12);
  await waitFor(() => expect(within(kartu).getByRole("button", { name: "Unduh Excel bulanan" }).disabled).toBe(false));

  const bulanLalu = shiftDate(AWAL_BULAN, -1).slice(0, 7);
  fireEvent.change(bulan, { target: { value: bulanLalu } });
  fireEvent.change(within(kartu).getByLabelText("Cabang yang diunduh"), { target: { value: "cabang-rusun" } });
  fireEvent.click(within(kartu).getByRole("button", { name: "Unduh Excel bulanan" }));
  await waitFor(() => expect(klik).toHaveBeenCalled());
  expect(permintaan(catatan, "GET", "/admin/recap/excel/monthly")[0].query).toEqual({ month: bulanLalu, branchId: "cabang-rusun" });
  expect(klik.mock.contexts[0].download).toBe(`laporan-rusun-${bulanLalu}.xlsx`);
});
