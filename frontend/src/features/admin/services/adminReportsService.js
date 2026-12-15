import { mockAdminReports } from "../data/mockAdminReports";
import { REPORT_STATUSES } from "../data/reportStatuses";

export const USE_ADMIN_REPORTS_MOCK = import.meta.env.VITE_ADMIN_REPORTS_USE_MOCK !== "false";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "/api/v1")
  .replace(/\/+$/, "");
const REPORTS_PATH = "/admin/reports";

function isReport(report) {
  return typeof report?.id === "string"
    && /^\d{4}-\d{2}-\d{2}$/.test(report.date)
    && Number.isFinite(Date.parse(report.date))
    && typeof report.branchId === "string"
    && typeof report.branchName === "string"
    && (report.picName === null || typeof report.picName === "string")
    && Object.hasOwn(REPORT_STATUSES, report.status)
    && [report.orderCount, report.revenue, report.expenses]
      .every((value) => value === null || Number.isFinite(value))
    && (report.submittedAt === null || (
      typeof report.submittedAt === "string" && Number.isFinite(Date.parse(report.submittedAt))
    ))
    && (report.revisionNote == null || typeof report.revisionNote === "string");
}

function checkReport(report) {
  if (!isReport(report)) throw new Error("Format detail laporan tidak sesuai.");
  return report;
}

async function request(path, { method = "GET", body, signal } = {}) {
  const token = localStorage.getItem("sj_token");
  if (!token) throw new Error("Sesi login tidak tersedia. Silakan masuk kembali.");

  const headers = { Accept: "application/json", Authorization: `Bearer ${token}` };
  if (body) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method, headers, signal, body: body && JSON.stringify(body),
  }).catch(() => {
    signal?.throwIfAborted();
    throw new Error("Tidak bisa terhubung ke server. Cek koneksi internet, lalu coba lagi.");
  });

  if (response.status === 401) throw new Error("Sesi login berakhir. Silakan masuk kembali.");
  if (response.status === 403) throw new Error("Akun ini tidak memiliki akses ke laporan.");

  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.message || "Gagal mengambil data laporan.");

  if (!Object.hasOwn(result ?? {}, "data")) throw new Error("Respons laporan tidak sesuai.");

  return result.data;
}

const reportPath = (id) => `${REPORTS_PATH}/${encodeURIComponent(id)}`;

export async function getAdminReports({ signal } = {}) {
  signal?.throwIfAborted();
  if (USE_ADMIN_REPORTS_MOCK) return mockAdminReports;

  const data = await request(REPORTS_PATH, { signal });
  const validBranches = Array.isArray(data?.branches) && data.branches.every(
    (branch) => typeof branch?.id === "string" && typeof branch.name === "string",
  );

  if (!validBranches || !Array.isArray(data.reports) || !data.reports.every(isReport)) {
    throw new Error("Format daftar laporan tidak sesuai.");
  }

  return data;
}

export async function getAdminReport({ id, signal }) {
  signal?.throwIfAborted();

  const report = USE_ADMIN_REPORTS_MOCK
    ? mockAdminReports.reports.find((item) => item.id === id)
    : await request(reportPath(id), { signal });

  return report == null ? null : checkReport(report);
}

// Kunci laporannya dibuka lagi, dan catatannya tampil di halaman PIC.
export async function requestReportRevision({ id, note }) {
  return checkReport(await request(`${reportPath(id)}/revision`, {
    method: "PATCH",
    body: { catatan: note },
  }));
}
