import Button from "../../../components/dashboard/Button";
import DataTable from "../../../components/dashboard/DataTable";
import { formatReportAmount, formatReportDate, formatReportTime } from "../../../utils/reportFormatters";
import ReportStatusPill from "./ReportStatusPill";

const COLUMNS = [
  { key: "date", header: "Tanggal", render: ({ date }) => <time dateTime={date} className="whitespace-nowrap">{formatReportDate(date)}</time> },
  { key: "branchName", header: "Cabang", className: "font-semibold" },
  { key: "picName", header: "PIC", render: ({ picName }) => picName || "—" },
  { key: "status", header: "Status", render: ({ status }) => <ReportStatusPill status={status} /> },
  { key: "orderCount", header: "Pesanan", align: "right", render: ({ orderCount }) => orderCount ?? "—" },
  {
    key: "revenue", header: "Pemasukan", align: "right", className: "font-semibold whitespace-nowrap",
    render: ({ revenue }) => formatReportAmount(revenue),
  },
  { key: "expenses", header: "Pengeluaran", align: "right", className: "whitespace-nowrap", render: ({ expenses }) => formatReportAmount(expenses) },
  { key: "submittedAt", header: "Jam kirim", className: "text-dash-muted", render: ({ submittedAt }) => formatReportTime(submittedAt) },
  {
    key: "action", header: "Aksi", srOnly: true, align: "right",
    render: ({ id, status, branchName, date }) => status !== "not_started" && (
      <Button to={`/admin/reports/${encodeURIComponent(id)}`} size="sm">
        Lihat{" "}<span className="sr-only">laporan {branchName}, {formatReportDate(date)}</span>
      </Button>
    ),
  },
];

export function AdminReportTable({ reports }) {
  return <DataTable label="Daftar laporan harian" columns={COLUMNS} rows={reports} minWidth="53rem" />;
}
