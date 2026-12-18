import Button from "../../../components/dashboard/Button";
import { formatLongDate, formatReportAmount, formatReportTime } from "../../../utils/reportFormatters";
import { whatsappLink } from "../../../utils/phone";
import ReportStatusPill from "./ReportStatusPill";

const STATUS_TEXT = {
  not_started: "belum dimulai",
  in_progress: "masih sedang diisi. Kalau sudah lengkap, jangan lupa tekan Kirim Laporan",
  needs_revision: "masih perlu direvisi. Catatan revisinya ada di halaman laporan",
};

function reminder(pic, branch, date) {
  const firstName = pic.name.split(/\s+/)[0];
  return `Halo ${firstName}, laporan harian Sambal Joelid cabang ${branch.name} untuk ${formatLongDate(date)} ${STATUS_TEXT[branch.status]}. `
    + `Bisa diisi lewat ${window.location.origin}/pic ya. Terima kasih.`;
}

export default function BranchStatusList({ branches, date }) {
  return (
    <ul className="divide-y divide-dash-line">
      {branches.map((branch) => {
        const needsReminder = branch.status !== "submitted";
        const pics = branch.pics.filter(({ phone }) => phone);
        return (
          <li key={branch.id} className="grid gap-3 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_8.5rem_7.5rem] sm:items-center lg:grid-cols-[minmax(0,1fr)_8.5rem_7.5rem_minmax(12rem,auto)]">
            <div className="min-w-0">
              <h3 className="font-semibold text-dash-ink">{branch.name}</h3>
              <p className="text-[13px] text-dash-muted">
                {branch.pics.length ? `PIC: ${branch.pics.map(({ name }) => name).join(", ")}` : "Belum ada PIC"}
              </p>
            </div>
            <div className="flex flex-col items-start gap-1">
              <ReportStatusPill status={branch.status} />
              {branch.submittedAt && <span className="text-xs text-dash-muted tabular">Dikirim {formatReportTime(branch.submittedAt)} WIB</span>}
            </div>
            <p className={`text-sm font-semibold tabular sm:text-right ${branch.revenue === null ? "hidden sm:block" : ""}`}>{formatReportAmount(branch.revenue)}</p>
            <div className="flex flex-wrap gap-2 sm:col-span-3 sm:justify-end lg:col-span-1">
              {branch.reportId && branch.status !== "not_started" && (
                <Button size="sm" to={`/admin/reports/${encodeURIComponent(branch.reportId)}`}>
                  Lihat{" "}<span className="sr-only">laporan {branch.name}</span>
                </Button>
              )}
              {needsReminder && pics.map((pic) => (
                <Button key={pic.phone} size="sm" variant="green" href={whatsappLink(pic.phone, reminder(pic, branch, date))}>
                  Ingatkan {pic.name.split(/\s+/)[0]}
                </Button>
              ))}
              {!branch.pics.length && <Button size="sm" variant="ghost" to="/admin/accounts">Atur PIC</Button>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
