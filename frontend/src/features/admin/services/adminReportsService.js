import { mockAdminReports } from "../data/mockAdminReports";
import { REPORT_STATUSES } from "../data/reportStatuses";

export const USE_ADMIN_REPORTS_MOCK = import.meta.env.VITE_ADMIN_REPORTS_USE_MOCK !== "false";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1")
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
    ));
}

async function request(path, signal) {
  const token = localStorage.getItem("sj_token");
  if (!token) throw new Error("Sesi login tidak tersedia. Silakan masuk kembali.");

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    signal,
  });

  if (response.status === 401) throw new Error("Sesi login berakhir. Silakan masuk kembali.");
  if (response.status === 403) throw new Error("Akun ini tidak memiliki akses ke laporan.");

  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.message || "Gagal mengambil data laporan.");

  if (!Object.hasOwn(result ?? {}, "data")) throw new Error("Respons laporan tidak sesuai.");

  return result.data;
}

// TODO Backend: sepakati dua endpoint serta format respons sebelum mengaktifkan mode API.
export async function getAdminReports({ signal } = {}) {
  signal?.throwIfAborted();
  if (USE_ADMIN_REPORTS_MOCK) return mockAdminReports;

  const data = await request(REPORTS_PATH, signal);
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
    : await request(`${REPORTS_PATH}/${encodeURIComponent(id)}`, signal);

  if (report == null) return null;
  if (!isReport(report)) throw new Error("Format detail laporan tidak sesuai.");

  return report;
}
