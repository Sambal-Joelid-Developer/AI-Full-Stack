import { useParams } from "react-router-dom";
import { ClipboardList, Clock, ReceiptText, Wallet } from "lucide-react";
import Card from "../../../components/dashboard/Card";
import { DataState, EmptyState } from "../../../components/dashboard/Feedback";
import PageHeader from "../../../components/dashboard/PageHeader";
import StatCard from "../../../components/dashboard/StatCard";
import useApi from "../../../hooks/useApi";
import useToast from "../../../hooks/useToast";
import { getAdminReport } from "../../../services/adminReportsService";
import { formatLongDate, formatReportAmount, formatReportTime } from "../../../utils/reportFormatters";
import ReportStatusPill from "../components/ReportStatusPill";
import ReportSteps from "../components/ReportSteps";
import RevisionForm from "../components/RevisionForm";

const BACK = { to: "/admin/reports", label: "Kembali" };

export default function AdminReportDetailPage() {
  const { reportId } = useParams();
  const toast = useToast();
  const report = useApi(({ signal }) => getAdminReport({ id: reportId, signal }), { key: reportId });
  const data = report.data;

  function handleRevised(updated) {
    report.update((previous) => ({ ...previous, ...updated }));
    toast("Permintaan revisi terkirim. Laporan terbuka lagi untuk PIC.");
  }

  if (!data) {
    return (
      <>
        <PageHeader back={BACK} title="Detail Laporan" />
        <Card><DataState loading={report.loading} error={report.error} onRetry={report.reload} /></Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        back={BACK}
        breadcrumb={["Daftar Laporan", data.branchName]}
        title={`Laporan ${data.branchName}`}
        description={`${formatLongDate(data.date)}, diisi ${data.picName || "PIC cabang"}.`}
        actions={<ReportStatusPill status={data.status} />}
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ClipboardList} tone="blue" label="Pesanan" value={data.orderCount ?? "—"} />
        <StatCard icon={Wallet} tone="green" label="Pemasukan" value={formatReportAmount(data.revenue)} />
        <StatCard icon={ReceiptText} tone="red" label="Pengeluaran" value={formatReportAmount(data.expenses)} />
        <StatCard icon={Clock} tone="yellow" label="Jam kirim" value={formatReportTime(data.submittedAt)} note="Waktu Indonesia Barat" />
      </div>

      <div role="status">
        {data.revisionNote && (
          <section className="mb-5 rounded-2xl border border-pill-red/25 bg-pill-red-bg p-5">
            <h2 className="text-sm font-semibold text-pill-red">Diminta diperbaiki</h2>
            <p className="mt-1 break-words whitespace-pre-line text-dash-ink">{data.revisionNote}</p>
          </section>
        )}
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_19rem] 2xl:grid-cols-[1fr_22rem]">
        {data.closing
          ? <ReportSteps closing={data.closing} />
          : <Card><EmptyState title="Laporan ini belum diisi">PIC belum memulai laporan untuk tanggal ini.</EmptyState></Card>}
        <div className="grid gap-5 xl:sticky xl:top-8">
          {data.status === "submitted" ? (
            <Card title="Minta revisi" description="Pakai kalau ada angka atau nota yang belum cocok.">
              <RevisionForm reportId={data.id} onSent={handleRevised} />
            </Card>
          ) : (
            <Card title="Revisi">
              <p className="text-sm text-dash-muted">
                {data.status === "needs_revision"
                  ? "Laporan sedang diperbaiki PIC. Setelah dikirim ulang, angkanya ikut dihitung lagi."
                  : "Revisi bisa diminta setelah PIC mengirim laporan."}
              </p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
