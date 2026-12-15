import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RouterProvider } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import { loginAs } from "./helpers/session";

// Mode database. Harus diatur sebelum halaman di-import.
vi.stubEnv("VITE_ADMIN_REPORTS_USE_MOCK", "false");
vi.stubEnv("VITE_API_URL", "/api/v1");
const { default: router } = await import("../src/routes/Router");

const CERVINO = {
  id: "id-cervino", date: "2026-12-15", branchId: "cabang-cervino", branchName: "Cervino", picName: "Sari",
  status: "submitted", orderCount: 72, revenue: 3195000, expenses: 97000,
  submittedAt: "2026-12-15T14:55:00.000Z", revisionNote: null,
};
const RUSUN = {
  ...CERVINO, id: "id-rusun", branchId: "cabang-rusun", branchName: "Rusun", status: "in_progress",
  orderCount: null, revenue: null, expenses: null, submittedAt: null,
};
const TEBET = { ...RUSUN, id: "2026-12-15-cabang-tebet", branchId: "cabang-tebet", branchName: "PSPT", picName: null, status: "not_started" };

let laporan;
let permintaan;
let tolakRevisi;

beforeEach(() => {
  laporan = [CERVINO, RUSUN, TEBET].map((item) => ({ ...item }));
  permintaan = [];
  tolakRevisi = null;
  loginAs("admin_pusat", { nama_lengkap: "Admin Pusat" });
  vi.stubGlobal("fetch", async (url, { method = "GET", body } = {}) => {
    const balas = (data) => ({ ok: true, status: 200, json: async () => ({ data }) });
    if (url.endsWith("/admin/reports")) {
      return balas({ branches: laporan.map(({ branchId, branchName }) => ({ id: branchId, name: branchName })), reports: laporan });
    }
    const item = laporan.find(({ id }) => url.includes(id));
    if (method === "PATCH" && tolakRevisi) {
      return { ok: false, status: 409, json: async () => ({ status: "fail", message: tolakRevisi }) };
    }
    if (method === "PATCH") {
      permintaan.push({ url, ...JSON.parse(body) });
      Object.assign(item, { status: "needs_revision", revisionNote: JSON.parse(body).catatan });
    }
    return balas(item);
  });
});

async function bukaDaftar() {
  await act(() => router.navigate("/admin/reports"));
  render(<RouterProvider router={router} />);
  return screen.findByRole("table");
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
  expect(within(baris("PSPT")).queryByRole("button")).toBeNull();
  expect(within(baris("Rusun")).getByRole("button")).toBeTruthy();
});

test("admin bisa minta revisi dengan alasan", async () => {
  await bukaDaftar();
  fireEvent.click(within(baris("Cervino")).getByRole("button"));
  const dialog = await screen.findByRole("dialog");
  const kirim = await within(dialog).findByRole("button", { name: "Minta revisi" });

  fireEvent.click(kirim);
  expect(within(dialog).getByRole("alert").textContent).toMatch(/apa yang harus diperbaiki/);
  expect(permintaan).toEqual([]);

  fireEvent.change(within(dialog).getByLabelText("Yang harus diperbaiki"), { target: { value: " Nota gas belum cocok " } });
  fireEvent.click(kirim);
  expect(await within(dialog).findByText("Nota gas belum cocok")).toBeTruthy();
  expect(within(dialog).getByText("Perlu revisi")).toBeTruthy();
  expect(within(dialog).queryByRole("button", { name: "Minta revisi" })).toBeNull();
  expect(permintaan).toEqual([{ url: "/api/v1/admin/reports/id-cervino/revision", catatan: "Nota gas belum cocok" }]);
  await waitFor(() => expect(screen.getByRole("button", { name: "Perlu revisi · 1" })).toBeTruthy());
});

test("penolakan dari server tampil dan alasannya tidak hilang", async () => {
  tolakRevisi = "Revisi cuma bisa diminta untuk laporan yang sudah terkirim.";
  await bukaDaftar();
  fireEvent.click(within(baris("Cervino")).getByRole("button"));
  const dialog = await screen.findByRole("dialog");
  const alasan = await within(dialog).findByLabelText("Yang harus diperbaiki");

  fireEvent.change(alasan, { target: { value: "Nota gas belum cocok" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Minta revisi" }));
  expect((await within(dialog).findByRole("alert")).textContent).toBe(tolakRevisi);
  expect(alasan.value).toBe("Nota gas belum cocok");
  expect(within(dialog).getByRole("button", { name: "Minta revisi" }).disabled).toBe(false);
});

test("laporan yang belum terkirim tidak bisa dimintai revisi", async () => {
  await bukaDaftar();
  fireEvent.click(within(baris("Rusun")).getByRole("button"));
  const dialog = await screen.findByRole("dialog");
  await within(dialog).findByText("Sedang diisi");
  expect(within(dialog).queryByRole("button", { name: "Minta revisi" })).toBeNull();
});

test("menu admin tidak menampilkan antrean pendaftaran PIC", async () => {
  await bukaDaftar();
  expect(screen.queryByText(/menunggu/)).toBeNull();
});
