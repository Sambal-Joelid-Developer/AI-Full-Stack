import { AlertCircle, CheckCircle2, Info, Lock } from "lucide-react";
import usePicReport from "../../../hooks/usePicReport";
import { USE_MOCK } from "../../../services/closingService";
import { formatTime } from "../../../utils/reportDate";

function getSaveStatus({ status, saveError, saving, isDirty, savedAt }) {
  if (status === "submitted") return [Lock, "Laporan terkunci"];
  if (saveError) return [AlertCircle, "Gagal menyimpan"];
  if (saving) return [Info, "Menyimpan..."];
  if (isDirty) return [Info, "Belum tersimpan"];
  if (!savedAt) return [Info, "Tersimpan otomatis saat diisi"];

  const time = formatTime(savedAt).replace(":", ".");
  return [CheckCircle2, `${USE_MOCK ? "Tersimpan di browser ini" : "Tersimpan otomatis"} · ${time}`];
}

export default function SaveStatus({ className = "kiriman-autosave-badge" }) {
  const report = usePicReport();
  if (!report.draft) return null;

  const [Icon, text] = getSaveStatus(report);

  return (
    <span className={className} role="status">
      <Icon size={16} aria-hidden="true" />
      {text}
    </span>
  );
}
