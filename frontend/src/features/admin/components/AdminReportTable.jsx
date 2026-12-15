import ReportStatusBadge from "./ReportStatusBadge";
import {
  formatReportAmount,
  formatReportDate,
  formatReportTime,
} from "../../../utils/reportFormatters";

const COLUMNS = [
  "Tanggal", "Cabang", "PIC", "Status", "Pesanan", "Pemasukan", "Pengeluaran", "Dikirim", "Aksi",
];

function ReportRow({ report, onOpen }) {
  const date = formatReportDate(report.date);

  return (
    <tr className="h-[clamp(2.5rem,3.95vw,3.5rem)] border-b border-stone-200 last:border-0 hover:bg-white/60 [&>td]:px-2 [&>td]:py-1.5">
      <td><time dateTime={report.date}>{date}</time></td>
      <td className="font-semibold">{report.branchName}</td>
      <td>{report.picName || "—"}</td>
      <td><ReportStatusBadge status={report.status} /></td>
      <td className="text-right tabular-nums">{report.orderCount ?? "—"}</td>
      <td className="text-right font-semibold whitespace-nowrap tabular-nums">{formatReportAmount(report.revenue)}</td>
      <td className="text-right whitespace-nowrap tabular-nums">{formatReportAmount(report.expenses)}</td>
      <td className="text-stone-600 tabular-nums">{formatReportTime(report.submittedAt)}</td>
      <td className="text-right">
        {report.status !== "not_started" && (
          <button type="button" aria-label={`Buka laporan ${report.branchName}, ${date}`} onClick={() => onOpen(report.id)} className="rounded-lg border border-green-joelid px-2 py-1 text-[0.9em] font-semibold text-green-joelid hover:bg-green-joelid/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-joelid">
            Buka
          </button>
        )}
      </td>
    </tr>
  );
}

export function AdminReportTable({ reports, onOpen }) {
  return (
    <div tabIndex={0} role="region" aria-label="Daftar laporan harian" className="relative overflow-x-auto rounded-xl border border-stone-300 bg-[#fffdf4] px-1 shadow-[0_4px_0_var(--color-stone-300)] focus-visible:outline-2 focus-visible:outline-green-joelid">
      <table className="w-full min-w-[43rem] border-collapse text-left">
        <thead>
          <tr className="border-b border-stone-300 text-[0.9em] text-stone-600 [&>th]:px-2 [&>th]:py-2.5">
            {COLUMNS.map((column, index) => (
              <th key={column} scope="col" className={index >= 4 && index <= 6 ? "text-right" : undefined}>
                {index === COLUMNS.length - 1 ? <span className="sr-only">{column}</span> : column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => <ReportRow key={report.id} report={report} onOpen={onOpen} />)}
        </tbody>
      </table>
    </div>
  );
}

const paginationButton = "rounded-md bg-green-joelid px-3 py-2.5 font-semibold text-white hover:bg-arang focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-joelid disabled:bg-stone-100 disabled:text-stone-500";

export function ReportPagination({ pagination }) {
  const { start, total, page, pageCount, pageSize, setPage } = pagination;

  return (
    <nav aria-label="Halaman daftar laporan" className="flex flex-wrap items-center justify-between gap-2 text-[0.9em]">
      <p aria-live="polite" className="text-stone-600">
        Menampilkan {start + 1} sampai {Math.min(start + pageSize, total)} dari {total} laporan
      </p>
      <div className="flex gap-2">
        <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className={paginationButton}>
          Sebelumnya
        </button>
        <button type="button" disabled={page === pageCount} onClick={() => setPage(page + 1)} className={paginationButton}>
          Berikutnya
        </button>
      </div>
    </nav>
  );
}
