import { AlertCircle, CalendarDays, Lock } from "lucide-react";
import usePicReport from "../../../hooks/usePicReport";
import useToday from "../../../hooks/useToday";
import { formatReportDate } from "../../../utils/reportDate";

function Notice({ tone = "warning", icon: Icon, action, children }) {
  return (
    <div
      className={`buka-feedback-banner flex-wrap buka-feedback-banner--${tone}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <Icon size={18} className="shrink-0" aria-hidden="true" />
      <span className="min-w-56 flex-1">{children}</span>
      {action}
    </div>
  );
}

// Hal penting soal laporan yang perlu diketahui PIC di langkah mana pun.
export default function ReportNotices({ showLocked }) {
  const {
    reportDate, status, revisionNote, revisions = [],
    saveError, saving, saveDraft, retryLoad, changeDate,
  } = usePicReport();
  const today = useToday();

  return (
    <>
      {reportDate !== today && (
        <Notice
          icon={CalendarDays}
          action={(
            <button
              type="button"
              className="pic-button pic-button-outline"
              onClick={() => changeDate(today)}
            >
              Buka laporan hari ini
            </button>
          )}
        >
          Ini laporan {formatReportDate(reportDate)}, bukan laporan hari ini.
        </Notice>
      )}

      {saveError && (
        <Notice
          tone="error"
          icon={AlertCircle}
          action={(
            <button
              type="button"
              className="pic-button pic-button-outline"
              disabled={saving}
              onClick={saveError.needsReload ? retryLoad : saveDraft}
            >
              {saveError.needsReload ? "Muat ulang" : "Coba lagi"}
            </button>
          )}
        >
          Isian terakhir belum tersimpan. {saveError.message}
        </Notice>
      )}

      {status === "needs_revision" && (
        <Notice icon={AlertCircle}>
          Admin Pusat minta laporan ini diperbaiki: {revisionNote}
        </Notice>
      )}

      {revisions.filter(({ tanggal }) => tanggal !== reportDate).map(({ tanggal, catatan }) => (
        <Notice
          key={tanggal}
          icon={AlertCircle}
          action={(
            <button
              type="button"
              className="pic-button pic-button-outline"
              onClick={() => changeDate(tanggal)}
            >
              Buka laporannya
            </button>
          )}
        >
          Laporan {formatReportDate(tanggal)} perlu diperbaiki: {catatan}
        </Notice>
      ))}

      {showLocked && status === "submitted" && (
        <Notice tone="success" icon={Lock}>
          Laporan ini sudah dikirim, jadi isinya terkunci. Kalau ada yang salah, minta Admin Pusat
          membukanya lagi.
        </Notice>
      )}
    </>
  );
}
