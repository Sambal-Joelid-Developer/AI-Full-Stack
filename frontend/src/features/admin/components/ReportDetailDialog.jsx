import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useAdminReport } from "../hooks/useAdminReports";
import {
  formatReportAmount,
  formatReportDate,
  formatReportTime,
} from "../utils/reportFormatters";
import ReportFeedback from "./ReportFeedback";
import ReportStatusBadge from "./ReportStatusBadge";

function ReportSummary({ report }) {
  const fields = [
    ["Tanggal", formatReportDate(report.date)],
    ["Cabang", report.branchName],
    ["PIC", report.picName || "—"],
    ["Status", <ReportStatusBadge status={report.status} />],
    ["Pesanan", report.orderCount ?? "—"],
    ["Pemasukan", formatReportAmount(report.revenue)],
    ["Pengeluaran", formatReportAmount(report.expenses)],
    ["Dikirim (WIB)", formatReportTime(report.submittedAt)],
  ];

  return (
    <dl className="grid grid-cols-2 gap-3">
      {fields.map(([label, value]) => (
        <div key={label} className="rounded-md border border-stone-200 p-2.5">
          <dt className="text-stone-600">{label}</dt>
          <dd className="mt-1 font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function ReportDetailDialog({ reportId, onClose }) {
  const dialogRef = useRef(null);
  const { data: report, loading, error, retry } = useAdminReport(reportId);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog ref={dialogRef} aria-labelledby="admin-report-detail-title" onClose={onClose} className="m-auto max-h-[90dvh] w-[min(30rem,calc(100%-2rem))] overflow-y-auto rounded-xl border border-stone-300 bg-[#fffdf4] p-4 text-arang backdrop:bg-arang/55 sm:p-5">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 id="admin-report-detail-title" className="font-heading text-lg font-extrabold">Detail Laporan</h2>
        <form method="dialog">
          <button type="submit" aria-label="Tutup detail laporan" className="rounded-md p-2 hover:bg-grey-nasi focus-visible:outline-2 focus-visible:outline-green-joelid">
            <X aria-hidden="true" size={19} />
          </button>
        </form>
      </header>
      {loading || error || !report ? (
        <ReportFeedback loading={loading} error={error} onRetry={retry} emptyMessage="Detail laporan tidak tersedia." />
      ) : (
        <ReportSummary report={report} />
      )}
    </dialog>
  );
}
