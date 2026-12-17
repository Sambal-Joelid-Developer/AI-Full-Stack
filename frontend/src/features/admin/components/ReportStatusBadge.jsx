import { REPORT_STATUSES } from "../../../data/reportStatuses";

const STATUS_STYLES = {
  submitted: "bg-green-joelid/10 text-green-joelid",
  needs_revision: "bg-red-cabai/10 text-red-700",
  in_progress: "bg-yellow-joelid/15 text-amber-900",
  not_started: "bg-stone-200 text-stone-700",
};

export default function ReportStatusBadge({ status }) {
  return (
    <span className={`inline-block rounded-md px-2 py-1 text-[0.9em] leading-tight whitespace-nowrap ${STATUS_STYLES[status]}`}>
      {REPORT_STATUSES[status]}
    </span>
  );
}
