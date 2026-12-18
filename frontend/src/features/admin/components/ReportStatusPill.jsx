import StatusPill from "../../../components/dashboard/StatusPill";
import { REPORT_STATUSES, REPORT_STATUS_TONES } from "../../../data/reportStatuses";

export default function ReportStatusPill({ status }) {
  return <StatusPill tone={REPORT_STATUS_TONES[status]}>{REPORT_STATUSES[status]}</StatusPill>;
}
