import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import router from "../src/routes/Router";
import { bukaAdmin, gagal, pasangApi } from "./helpers/admin";

const CLOSING = {
  opening: { time: "08:00", staff: "Sari" },
  stocks: [
    { id: "lele", name: "Lele", unit: "ekor", initial: 40, note: "", actual: 6, reason: "" },
    { id: "beras", name: "Beras", unit: "kg", initial: 10, note: "Sisa kemarin basah", actual: 2, reason: "" },
  ],
  stockDeliveries: [{ id: "k1", time: "10:15", materialId: "lele", quantity: 30, source: "Gudang pusat" }],
  noDeliveryToday: false,
  orders: [
    { id: "o1", customer: "Pak Andi", type: "Makan di tempat", lele: 2, ayam: 0, bandeng: 0, nasi: 2, payment: "Tunai", amount: 44000 },
    { id: "o2", customer: "Bu Rina", type: "Bungkus", lele: 1, ayam: 1, bandeng: 0, nasi: 2, payment: "QRIS", amount: 40000 },
    {
      id: "o3", customer: "Mas Eko", type: "Bungkus", lele: 0, ayam: 0, bandeng: 0, nasi: 1, payment: "Tunai", amount: 12000,
      items: [{ id: "menu-5", menuItemId: "5", name: "Tahu", unitPrice: 2000, qty: 3, subtotal: 6000 }, { id: "menu-1", menuItemId: "1", name: "Nasi Putih", unitPrice: 5000, qty: 1, subtotal: 5000 }],
    },
  ],
  deliveries: [{ id: "gofood", name: "GoFood", orders: 12, sales: 600000, fee: 20 }],
  expenses: [{ id: "e1", description: "Gas", amount: 60000 }, { id: "e2", description: "Es batu", amount: 37000 }],
};

const CERVINO = {
  id: "id-cervino", date: "2026-12-15", branchId: "cabang-cervino", branchName: "Cervino", picName: "Sari",
  status: "submitted", orderCount: 72, revenue: 3195000, expenses: 97000,
  submittedAt: "2026-12-15T14:55:00.000Z", revisionNote: null,
};
const RUSUN = {
  ...CERVINO, id: "id-rusun", branchId: "cabang-rusun", branchName: "Rusun", status: "in_progress",
  orderCount: null, revenue: null, expenses: null, submittedAt: null,
};
const PSPT = { ...RUSUN, id: "2026-12-15-cabang-pspt", branchId: "cabang-pspt", branchName: "PSPT", picName: null, status: "not_started" };

let laporan;
let revisi;
let tolakRevisi;

beforeEach(() => {
  laporan = [CERVINO, RUSUN, PSPT].map((item) => ({ ...item }));
  revisi = [];
  tolakRevisi = null;
  pasangApi(({ method, path, isi }) => {
    if (path === "/admin/reports") {
      return { branches: laporan.map(({ branchId, branchName }) => ({ id: branchId, name: branchName })), reports: laporan };
    }
    const item = laporan.find(({ id }) => path.startsWith(`/admin/reports/${id}`));
    if (!item) return undefined;
    if (method === "PATCH") {
      if (tolakRevisi) return gagal(409, tolakRevisi);
      revisi.push({ path, ...isi });
      Object.assign(item, { status: "needs_revision", revisionNote: isi.catatan });
    }
    return { ...item, closing: item.status === "not_started" ? null : CLOSING };
  });
});

async function bukaDaftar() {
  await bukaAdmin("/admin/reports");
  return screen.findByRole("table");
}

async function bukaDetail(cabang) {
  await bukaDaftar();
  fireEvent.click(within(baris(cabang)).getByRole("link", { name: /Lihat/ }));
  return screen.findByRole("heading", { level: 1, name: `Laporan ${cabang}` });
}

const baris = (cabang) => screen.getByText(cabang, { selector: "td" }).closest("tr");

test("daftar laporan memakai data dari server", async () => {
  await bukaDaftar();
  expect(within(baris("Cervino")).getByText("Rp 3.195.000")).toBeTruthy();
  expect(within(baris("PSPT")).getByText("Belum mulai")).toBeTruthy();
  expect(screen.queryByText("Data contoh")).toBeNull();
});

test("laporan yang belum mulai tidak punya isi untuk dibuka", async () => {
  await bukaDaftar();
  expect(within(baris("PSPT")).queryByRole("link")).toBeNull();
  expect(within(baris("Rusun")).getByRole("link", { name: /Lihat/ })).toBeTruthy();
});

test("detail laporan menampilkan isi tiap langkah", async () => {
  await bukaDetail("Cervino");
  expect(router.state.location.pathname).toBe("/admin/reports/id-cervino");

  const bukaToko = screen.getByRole("heading", { name: "Buka Toko" }).closest("section");
  expect(within(bukaToko).getByText("Sisa kemarin basah")).toBeTruthy();
  const kiriman = screen.getByRole("heading", { name: "Kiriman" }).closest("section");
  expect(within(kiriman).getByText("Gudang pusat")).toBeTruthy();
  expect(within(kiriman).getByText("Lele")).toBeTruthy();
  const closing = screen.getByRole("heading", { name: "Closing" }).closest("section");
  expect(within(closing).getByText("GoFood")).toBeTruthy();
  expect(within(closing).getByText("Es batu")).toBeTruthy();
  expect(within(closing).getByText("Pak Andi")).toBeTruthy();
  expect(screen.getByText("3 tahu, 1 nasi putih")).toBeTruthy();
});

test("admin bisa minta revisi dengan alasan", async () => {
  await bukaDetail("Cervino");
  const kirim = screen.getByRole("button", { name: "Minta revisi" });

  fireEvent.click(kirim);
  expect((await screen.findByRole("alert")).textContent).toMatch(/apa yang harus diperbaiki/);
  expect(revisi).toEqual([]);

  fireEvent.change(screen.getByLabelText(/Yang harus diperbaiki/), { target: { value: " Nota gas belum cocok " } });
  fireEvent.click(kirim);
  expect(await screen.findByText("Nota gas belum cocok")).toBeTruthy();
  expect(screen.getAllByText("Perlu revisi").length).toBeGreaterThan(0);
  expect(screen.queryByRole("button", { name: "Minta revisi" })).toBeNull();
  expect(revisi).toEqual([{ path: "/admin/reports/id-cervino/revision", catatan: "Nota gas belum cocok" }]);

  fireEvent.click(screen.getByRole("link", { name: /Kembali/ }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Perlu revisi 1" })).toBeTruthy());
});

test("penolakan dari server tampil dan alasannya tidak hilang", async () => {
  tolakRevisi = "Revisi cuma bisa diminta untuk laporan yang sudah terkirim.";
  await bukaDetail("Cervino");
  const alasan = screen.getByLabelText(/Yang harus diperbaiki/);

  fireEvent.change(alasan, { target: { value: "Nota gas belum cocok" } });
  fireEvent.click(screen.getByRole("button", { name: "Minta revisi" }));
  expect((await screen.findByRole("alert")).textContent).toBe(tolakRevisi);
  expect(alasan.value).toBe("Nota gas belum cocok");
  expect(screen.getByRole("button", { name: "Minta revisi" }).disabled).toBe(false);
});

test("laporan yang belum terkirim tidak bisa dimintai revisi", async () => {
  await bukaDetail("Rusun");
  expect(screen.getAllByText("Sedang diisi").length).toBeGreaterThan(0);
  expect(screen.queryByRole("button", { name: "Minta revisi" })).toBeNull();
});

test("menu admin tidak menampilkan antrean pendaftaran PIC", async () => {
  await bukaDaftar();
  expect(screen.queryByText(/menunggu/)).toBeNull();
});
