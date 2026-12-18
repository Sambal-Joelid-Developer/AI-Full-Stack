import { useState } from "react";
import { SendHorizontal } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import { inputClass } from "../../../components/dashboard/Field";
import { QUICK_REPLIES } from "../../../data/quickReplies";
import { formatReportTime } from "../../../utils/reportFormatters";

// Kotak balas. Enter mengirim, Shift+Enter membuat baris baru.
export default function ReplyBox({ conversation, onSend }) {
  const [text, setText] = useState("");
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const locked = !conversation.canReply;

  async function send() {
    if (!text.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      await onSend(text.trim());
      setText("");
    } catch (sendError) {
      setError(sendError.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid gap-2 border-t border-dash-line bg-white p-3">
      {locked ? (
        <p className="rounded-xl bg-pill-yellow-bg px-3.5 py-2.5 text-[13px] text-pill-yellow">
          Sudah lewat 24 jam sejak pesan terakhir pelanggan. Aturan WhatsApp hanya mengizinkan balasan bebas dalam 24 jam,
          jadi kotak balas terbuka lagi setelah pelanggan menulis.
        </p>
      ) : (
        <div role="group" aria-label="Balasan cepat" className="flex gap-2 overflow-x-auto pb-1">
          {QUICK_REPLIES.map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => setText(reply)}
              className="max-w-64 shrink-0 truncate rounded-full border border-dash-line bg-dash-head/60 px-3 py-1.5 text-xs text-dash-ink hover:bg-pill-yellow-bg focus-visible:outline-2 focus-visible:outline-dash-green"
            >
              {reply}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={(event) => { event.preventDefault(); send(); }} className="flex items-end gap-2">
        <textarea
          aria-label="Tulis balasan"
          rows={2}
          maxLength={4096}
          value={text}
          disabled={locked}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
          placeholder={locked ? "Menunggu pelanggan menulis lagi" : "Tulis balasan…"}
          className={`${inputClass} max-h-40 resize-none py-2.5`}
        />
        <Button type="submit" variant="primary" icon={SendHorizontal} disabled={locked || sending || !text.trim()}>
          {sending ? "Mengirim…" : "Kirim"}
        </Button>
      </form>
      {error && <p role="alert" className="text-xs font-medium text-dash-danger">{error}</p>}
      {!locked && conversation.replyUntil && !conversation.simulated && (
        <p className="text-[11px] text-dash-muted">Bisa dibalas sampai pukul {formatReportTime(conversation.replyUntil)}.</p>
      )}
    </div>
  );
}
