import { useState } from "react";
import ProtectedRoute from "../../../components/ProtectedRoute";
import AdminLayout from "../components/AdminLayout";
import { AdminReportTable, ReportPagination } from "../components/AdminReportTable";
import ReportDetailDialog from "../components/ReportDetailDialog";
import ReportFeedback from "../components/ReportFeedback";
import { ReportFilters, ReportStatusFilters } from "../components/ReportFilters";
import { useAdminReports } from "../hooks/useAdminReports";
import { USE_ADMIN_REPORTS_MOCK } from "../services/adminReportsService";

function getAdminName() {
  const user = JSON.parse(localStorage.getItem("sj_user"));
  const name = typeof user?.nama_lengkap === "string" ? user.nama_lengkap.trim() : "";

  return name || "Admin Pusat";
}

function AdminReports() {
  const [reportId, setReportId] = useState(null);
  const [adminName] = useState(getAdminName);
  const {
    loading, error, retry, filters, branches, invalidRange, changeFilter,
    resetFilters, status, counts, changeStatus, visibleReports, pagination,
  } = useAdminReports();

  return (
    <AdminLayout adminName={adminName} showMock={USE_ADMIN_REPORTS_MOCK}>
      <header className="relative isolate flex min-h-[clamp(10.75rem,16.9vw,15.25rem)] flex-wrap items-center justify-between gap-3 overflow-hidden rounded-xl border border-arang/20 bg-green-joelid px-[clamp(1rem,2.3vw,2rem)] py-5 text-white shadow-[0_6px_0_var(--color-yellow-500)]">
        <div aria-hidden="true" className="pointer-events-none absolute -top-[70%] left-[43%] -z-10 aspect-square w-[30%] rounded-full border-[clamp(1rem,2.6vw,2.375rem)] border-yellow-joelid/15" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-[8%] -bottom-[60%] -z-10 aspect-square w-[22%] rounded-full border-[clamp(0.75rem,2.1vw,1.875rem)] border-yellow-joelid/10" />
        <div>
          <h1 className="font-heading text-[clamp(1.5rem,3vw,2.75rem)] font-extrabold leading-tight">Daftar Laporan</h1>
          <p className="mt-2 text-white/90">Semua laporan harian yang dikirim PIC dari 6 cabang.</p>
        </div>
        {USE_ADMIN_REPORTS_MOCK && (
          <span className="rounded-md bg-amber-50 px-3 py-2 text-[0.9em] font-semibold text-amber-900">Data contoh</span>
        )}
      </header>

      <ReportFilters filters={filters} branches={branches} invalidRange={invalidRange} onChange={changeFilter} onReset={resetFilters} />

      <ReportStatusFilters status={status} counts={loading || error ? null : counts} onChange={changeStatus} />

      {loading || error || visibleReports.length === 0 ? (
        <ReportFeedback loading={loading} error={error} onRetry={retry} emptyMessage={invalidRange ? "Periksa rentang tanggal pada saringan laporan." : undefined} />
      ) : (
        <>
          <AdminReportTable reports={visibleReports} onOpen={setReportId} />
          <ReportPagination pagination={pagination} />
        </>
      )}

      {reportId && <ReportDetailDialog key={reportId} reportId={reportId} onClose={() => setReportId(null)} />}
    </AdminLayout>
  );
}

export default function AdminReportsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin_pusat"]}>
      <AdminReports />
    </ProtectedRoute>
  );
}
