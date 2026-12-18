import { FileSpreadsheet } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import Card from "../../../components/dashboard/Card";
import { DataState, EmptyState } from "../../../components/dashboard/Feedback";
import PageHeader from "../../../components/dashboard/PageHeader";
import Pagination from "../../../components/dashboard/Pagination";
import { useAdminReports } from "../../../hooks/useAdminReports";
import { AdminReportTable } from "../components/AdminReportTable";
import { ReportFilters, ReportStatusTabs } from "../components/ReportFilters";

export default function AdminReportsPage() {
  const {
    loading, error, reload, filters, branches, invalidRange, changeFilter,
    resetFilters, status, counts, changeStatus, visibleReports, pagination,
  } = useAdminReports();
  const { start, total, page, pageCount, pageSize, setPage } = pagination;

  return (
    <>
      <PageHeader
        title="Daftar Laporan"
        description="Semua laporan harian dari PIC tiap cabang. Buka laporannya untuk melihat isi tiap langkah atau meminta revisi."
        actions={<Button to="/admin/recap" icon={FileSpreadsheet}>Rekap dan Excel</Button>}
      />
      <Card bodyClassName="grid gap-5 p-5">
        <ReportFilters filters={filters} branches={branches} invalidRange={invalidRange} onChange={changeFilter} onReset={resetFilters} />
        <ReportStatusTabs status={status} counts={loading || error ? null : counts} onChange={changeStatus} />
        <DataState
          loading={loading}
          error={error}
          onRetry={reload}
          empty={visibleReports.length === 0 && (
            <EmptyState title="Belum ada laporan yang cocok">
              {invalidRange ? "Periksa rentang tanggal pada saringan." : "Coba ubah saringan, atau tunggu PIC mengirim laporan hari ini."}
            </EmptyState>
          )}
        >
          <AdminReportTable reports={visibleReports} />
          <Pagination
            label="Halaman daftar laporan"
            page={page}
            pageCount={pageCount}
            onChange={setPage}
            summary={`Menampilkan ${start + 1} sampai ${Math.min(start + pageSize, total)} dari ${total} laporan`}
          />
        </DataState>
      </Card>
    </>
  );
}
