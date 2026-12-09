import { AlertCircle, ClipboardList, LoaderCircle } from "lucide-react";

export default function ReportFeedback({ loading, error, onRetry, emptyMessage = "Tidak ada laporan yang sesuai dengan saringan." }) {
  const Icon = loading ? LoaderCircle : error ? AlertCircle : ClipboardList;
  const message = loading ? "Memuat laporan…" : error || emptyMessage;

  return (
    <div role={error ? "alert" : "status"} className="grid justify-items-center gap-3 rounded-xl border border-stone-300 bg-[#fffdf4] px-4 py-8 text-center">
      <Icon aria-hidden="true" size={24} className={loading ? "animate-spin motion-reduce:animate-none" : undefined} />
      <p>{message}</p>
      {error && (
        <button type="button" onClick={onRetry} className="rounded-md border border-green-joelid px-3 py-2 font-semibold text-green-joelid hover:bg-green-joelid/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-joelid">
          Coba lagi
        </button>
      )}
    </div>
  );
}
