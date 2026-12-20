import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { getOperationalDate, shiftDate } from "../src/utils/reportDate";
import { bukaAdmin, gagal, pasangApi, permintaan } from "./helpers/admin";

const HARI_INI = getOperationalDate();

const dashboard = (date) => ({
  date,
  total: {
    sentReports: 1, orders: 80, ojolOrders: 20, direct: 2500000, ojol: 695000, revenue: 3195000, expenses: 97000, net: 3098000,
  },
  topExpense: { name: "Gas", amount: 60000 },
  stockIssues: [{ branchName: "Cervino", material: "Lele", unit: "ekor", difference: -2, reason: "Dua ekor mati" }],
  week: Array.from({ length: 7 }, (_, index) => ({
    date: shiftDate(date, index - 6), revenue: index === 6 ? 3195000 : 2000000, sentReports: index === 6 ? 1 : 3,
  })),
  branches: [
    {
      id: "cabang-cervino", name: "Cervino", reportId: "id-cervino", status: "submitted",
      submittedAt: "2026-12-15T14:55:00.000Z", revenue: 3195000, pics: [{ name: "Sari", phone: "081234567890" }],
    },
    {
      id: "cabang-rusun", name: "Rusun", reportId: "id-rusun", status: "in_progress",
      submittedAt: null, revenue: null, pics: [{ name: "Joko", phone: "081298765432" }],
    },
    { id: "cabang-pspt", name: "PSPT", reportId: null, status: "not_started", submittedAt: null, revenue: null, pics: [] },
  ],
});

const percakapan = (id, needsReply) => ({
  id, phone: "6281311112222", name: `Pelanggan ${id}`, simulated: true, unread: needsReply ? 1 : 0, done: !needsReply,
  note: null, needsReply, canReply: true, replyUntil: null,
  lastMessage: { direction: "masuk", status: "simulated", type: "text", text: "Halo", at: "2026-12-15T10:00:00.000Z" },
});

let catatan;
let gagalkanPspt;
let laporanLama;

let panelUrl;
beforeEach(() => {
  panelUrl = null;
  gagalkanPspt = false;
  laporanLama = false;
  catatan = pasangApi(({ path, query }) => {
    if (path === "/admin/dashboard") return dashboard(query.date ?? HARI_INI);
    if (gagalkanPspt && path === "/admin/forecast" && query.branchId === "cabang-pspt") return gagal(500, "Server sedang sibuk.");
    if (path === "/admin/forecast" && query.branchId === "cabang-rusun") {
      return {
        branches: [], branchId: "cabang-rusun", branchName: "Rusun", minimumDays: 7, availableDays: 7,
        lastReportDate: HARI_INI, ready: true,
        materials: [{ name: "Lele", unit: "ekor", average: 24.9, remaining: 0, suggestion: 25, history: [], forecast: [] }],
      };
    }
    if (path === "/admin/forecast" && laporanLama) {
      return {
        branches: [], branchId: "cabang-cervino", branchName: "Cervino", minimumDays: 7, availableDays: 0,
        lastReportDate: "2026-10-31", ready: true, usesOldReports: true,
        materials: [{ name: "Lele", unit: "ekor", average: 24.9, remaining: 0, suggestion: 25, history: [], forecast: [] }],
      };
    }
    if (path === "/admin/forecast") {
      return {
        branches: [], branchId: "cabang-cervino", branchName: "Cervino", minimumDays: 7, availableDays: 3,
        lastReportDate: HARI_INI, ready: false, materials: [],
      };
    }
    if (path === "/admin/whatsapp") {
      if (panelUrl) return { connected: true, missing: [], panelUrl, conversations: [] };
      return { connected: false, missing: [], conversations: [percakapan("a", true), percakapan("b", true), percakapan("c", false)] };
    }
    return undefined;
  });
});

const barisCabang = (nama) => screen.getByRole("heading", { name: nama, level: 3 }).closest("li");

test("kartu angka memakai data dari laporan yang sudah terkirim", async () => {
  await bukaAdmin("/admin/dashboard");
  const pemasukan = (await screen.findByRole("heading", { name: "Pemasukan" })).closest("section");
  expect(within(pemasukan).getByText("Rp 3.195.000")).toBeTruthy();
  expect(within(pemasukan).getByText(/dari 1 laporan/)).toBeTruthy();
  expect(within(screen.getByRole("heading", { name: "Pengeluaran" }).closest("section")).getByText(/Gas/)).toBeTruthy();
  expect(within(screen.getByRole("heading", { name: "Laporan masuk" }).closest("section")).getByText("1/3")).toBeTruthy();
  expect(within(screen.getByRole("heading", { name: "Total pesanan" }).closest("section")).getByText(/25% lewat ojol/)).toBeTruthy();
});

test("PIC cabang yang belum kirim bisa diingatkan lewat WhatsApp", async () => {
  await bukaAdmin("/admin/dashboard");
  await screen.findByRole("heading", { name: "Rusun", level: 3 });

  const ingatkan = within(barisCabang("Rusun")).getByRole("link", { name: /Ingatkan Joko/ });
  expect(ingatkan.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/6281298765432\?text=/);
  expect(decodeURIComponent(ingatkan.getAttribute("href"))).toMatch(/Rusun/);
  expect(within(barisCabang("Cervino")).queryByRole("link", { name: /Ingatkan/ })).toBeNull();
  expect(within(barisCabang("PSPT")).getByText("Belum ada PIC")).toBeTruthy();
});

test("jumlah chat yang perlu dibalas tampil di dashboard dan di menu", async () => {
  await bukaAdmin("/admin/dashboard");
  const kartu = (await screen.findByRole("heading", { name: "Perlu dibalas di WhatsApp" })).closest("section");
  await waitFor(() => expect(within(kartu).getByText("2")).toBeTruthy());
  expect(screen.getByRole("link", { name: /^WhatsApp.*, perlu dibalas: 2$/ })).toBeTruthy();
});

test("selama panel WhatsApp luar dipakai, dashboard tidak mengaku tahu jumlah chat yang perlu dibalas", async () => {
  panelUrl = "https://panel.tes";
  await bukaAdmin("/admin/dashboard");
  const kartu = (await screen.findByRole("heading", { name: "Chat WhatsApp" })).closest("section");
  expect(within(kartu).queryByText(/percakapan/)).toBeNull();
  expect(within(kartu).getByRole("link", { name: "Buka" }).getAttribute("href")).toBe("/admin/whatsapp");
});

test("selisih stok dan prediksi stok ikut tampil", async () => {
  await bukaAdmin("/admin/dashboard");
  expect(await screen.findByText("Dua ekor mati")).toBeTruthy();
  expect(await screen.findByText(/baru 3 dari 7 hari/)).toBeTruthy();
});

test("prediksi di dashboard bisa dipilih per cabang dan tombolnya membuka cabang yang sama", async () => {
  await bukaAdmin("/admin/dashboard");
  const kartu = (await screen.findByRole("heading", { name: "Prediksi stok besok" })).closest("section");
  const pilihan = within(kartu).getByLabelText("Cabang");
  expect(within(pilihan).getAllByRole("option").map(({ textContent }) => textContent)).toEqual(["Cervino", "Rusun", "PSPT"]);
  expect(await within(kartu).findByText(/baru 3 dari 7 hari/)).toBeTruthy();
  expect(pilihan.value).toBe("cabang-cervino");

  fireEvent.change(pilihan, { target: { value: "cabang-rusun" } });
  expect(await within(kartu).findByText("Kirim 25 ekor")).toBeTruthy();
  expect(within(kartu).queryByText(/baru 3 dari 7 hari/)).toBeNull();
  expect(permintaan(catatan, "GET", "/admin/forecast").at(-1).query).toEqual({ branchId: "cabang-rusun" });

  fireEvent.click(within(kartu).getByRole("link", { name: "Lihat prediksi" }));
  await screen.findByRole("heading", { level: 1, name: "Prediksi & Rekomendasi" });
  await waitFor(() => expect(permintaan(catatan, "GET", "/admin/forecast").length).toBe(3));
  expect(permintaan(catatan, "GET", "/admin/forecast").at(-1).query).toEqual({ branchId: "cabang-rusun" });
});

test("cabang lain tetap bisa dipilih saat prediksi satu cabang gagal dimuat", async () => {
  await bukaAdmin("/admin/dashboard");
  const kartu = (await screen.findByRole("heading", { name: "Prediksi stok besok" })).closest("section");
  await within(kartu).findByText(/baru 3 dari 7 hari/);
  gagalkanPspt = true;
  fireEvent.change(within(kartu).getByLabelText("Cabang"), { target: { value: "cabang-pspt" } });
  expect(await within(kartu).findByText("Server sedang sibuk.")).toBeTruthy();
  fireEvent.change(within(kartu).getByLabelText("Cabang"), { target: { value: "cabang-rusun" } });
  expect(await within(kartu).findByText("Kirim 25 ekor")).toBeTruthy();
});

test("ganti tanggal mengambil angka tanggal itu dan Excel ikut tanggal yang dipilih", async () => {
  const URL_ASLI = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  URL.createObjectURL = vi.fn(() => "blob:rekap");
  URL.revokeObjectURL = vi.fn();
  const klik = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

  await bukaAdmin("/admin/dashboard");
  const kemarin = shiftDate(HARI_INI, -1);
  fireEvent.change(await screen.findByLabelText("Tanggal laporan"), { target: { value: kemarin } });
  await waitFor(() => expect(permintaan(catatan, "GET", "/admin/dashboard").at(-1).query).toEqual({ date: kemarin }));

  fireEvent.click(screen.getByRole("button", { name: "Unduh Excel" }));
  await waitFor(() => expect(klik).toHaveBeenCalled());
  expect(permintaan(catatan, "GET", "/admin/recap/excel")[0].query).toEqual({ from: kemarin, to: kemarin });

  klik.mockRestore();
  URL.createObjectURL = URL_ASLI.create;
  URL.revokeObjectURL = URL_ASLI.revoke;
});

test("perkiraan dari laporan lama tidak disebut prediksi besok di dashboard", async () => {
  laporanLama = true;
  await bukaAdmin("/admin/dashboard");
  const kartu = (await screen.findByRole("heading", { name: "Prediksi stok besok" })).closest("section");
  expect(await within(kartu).findByText(/baru 0 dari 7 hari laporan/)).toBeTruthy();
  expect(within(kartu).queryByText(/Kirim 25 ekor/)).toBeNull();
});
