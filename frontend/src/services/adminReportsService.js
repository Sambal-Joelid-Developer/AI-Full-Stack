import { REPORT_STATUSES } from "../data/reportStatuses";
import { adminRequest } from "./adminApi";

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

const reportPath = (id) => `${REPORTS_PATH}/${encodeURIComponent(id)}`;

export async function getAdminReports({ signal } = {}) {
  signal?.throwIfAborted();

  const data = await adminRequest(REPORTS_PATH, { signal });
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

  return checkReport(await adminRequest(reportPath(id), { signal }));
}

// Kunci laporannya dibuka lagi, dan catatannya tampil di halaman PIC.
export async function requestReportRevision({ id, note }) {
  return checkReport(await adminRequest(`${reportPath(id)}/revision`, {
    method: "PATCH",
    body: { catatan: note },
  }));
}
