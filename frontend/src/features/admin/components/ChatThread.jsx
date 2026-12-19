import { useEffect, useRef } from "react";
import { formatLongDate, formatReportTime, toJakartaDate } from "../../../utils/reportFormatters";

const STATUS_LABELS = {
  sending: "Mengirim",
  sent: "Terkirim",
  delivered: "Sampai",
  read: "Dibaca",
  failed: "Gagal terkirim",
  simulated: "Simulasi",
};

function groupByDay(messages) {
  const days = [];
  for (const message of messages) {
    const day = toJakartaDate(message.createdAt);
    if (days.at(-1)?.day !== day) days.push({ day, messages: [] });
    days.at(-1).messages.push(message);
  }
  return days;
}

function Bubble({ message }) {
  const outgoing = message.direction === "keluar";
  return (
    <li className={`flex ${outgoing ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-[0_1px_1px_rgb(31_36_33/.06)] sm:max-w-[70%] ${outgoing
        ? "rounded-br-md bg-pill-green-bg text-dash-ink"
        : "rounded-bl-md border border-dash-line bg-white text-dash-ink"}`}>
        {outgoing && <p className="mb-0.5 text-[11px] font-semibold text-pill-green">{message.fromAi ? "AI Sambal Joelid" : message.adminName || "Admin"}</p>}
        <p className="break-words whitespace-pre-wrap">{message.text || `[${message.type}]`}</p>
        <p className="mt-1 flex justify-end gap-2 text-[11px] text-dash-muted tabular">
          <time dateTime={message.createdAt}>{formatReportTime(message.createdAt)}</time>
          {outgoing && <span className={message.status === "failed" ? "font-semibold text-dash-danger" : ""}>{STATUS_LABELS[message.status]}</span>}
        </p>
        {message.failReason && <p className="mt-1 text-xs text-dash-danger">{message.failReason}</p>}
      </div>
    </li>
  );
}

// Isi percakapan. Halaman otomatis turun ke pesan terbaru setiap ada pesan baru.
export default function ChatThread({ name, messages }) {
  const logRef = useRef(null);
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [lastId]);

  return (
    <div ref={logRef} role="log" aria-label={`Percakapan dengan ${name}`} aria-live="polite" className="min-h-0 flex-1 overflow-y-auto bg-dash-bg px-4 py-4">
      {messages.length === 0 && <p className="py-10 text-center text-sm text-dash-muted">Belum ada pesan.</p>}
      {groupByDay(messages).map(({ day, messages: dayMessages }) => (
        <section key={day} aria-label={formatLongDate(day)} className="grid gap-2">
          <p className="sticky top-0 z-10 my-2 justify-self-center rounded-full bg-white/95 px-3 py-1 text-[11px] font-medium text-dash-muted shadow-sm">
            {formatLongDate(day)}
          </p>
          <ul className="grid gap-2">
            {dayMessages.map((message) => <Bubble key={message.id} message={message} />)}
          </ul>
        </section>
      ))}
    </div>
  );
}
