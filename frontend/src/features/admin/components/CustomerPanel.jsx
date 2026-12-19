import { useState } from "react";
import Button from "../../../components/dashboard/Button";
import Field, { inputClass } from "../../../components/dashboard/Field";
import StatusPill from "../../../components/dashboard/StatusPill";
import { CHAT_MODES } from "../../../data/chatModes";
import { contactName, formatPhone, isHiddenPhone, whatsappLink } from "../../../utils/phone";
import { formatReportTime } from "../../../utils/reportFormatters";

// Info pelanggan dan catatan internal. Catatan cuma terlihat oleh admin, tidak dikirim ke pelanggan.
export default function CustomerPanel({ conversation, bot, onChangeMode, onSaveNote }) {
  const [note, setNote] = useState(conversation.note ?? "");
  const [saving, setSaving] = useState(false);
  const { simulated, canReply, replyUntil } = conversation;
  const changed = note.trim() !== (conversation.note ?? "").trim();

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await onSaveNote(note.trim());
    } finally {
      setSaving(false);
    }
  }

  return (
    <aside aria-label="Info pelanggan" className="grid content-start gap-4 p-4">
      <div>
        <h2 className="text-sm font-semibold text-dash-ink">{contactName(conversation)}</h2>
        <p className="text-[13px] text-dash-muted tabular">{formatPhone(conversation.phone)}</p>
      </div>
      <dl className="grid gap-3 text-[13px]">
        <div className="flex items-center justify-between gap-2">
          <dt className="whitespace-nowrap text-dash-muted">Status</dt>
          <dd>
            {conversation.done && <StatusPill tone="green">Selesai</StatusPill>}
            {!conversation.done && conversation.needsReply && <StatusPill tone="yellow">Perlu dibalas</StatusPill>}
            {!conversation.done && !conversation.needsReply && <StatusPill tone="blue">Sudah dibalas</StatusPill>}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="whitespace-nowrap text-dash-muted">Batas balas</dt>
          <dd className="text-right font-medium tabular">
            {simulated && "Tanpa batas (simulasi)"}
            {!simulated && !canReply && "Lewat 24 jam"}
            {!simulated && canReply && (replyUntil ? `Sampai ${formatReportTime(replyUntil)}` : "Tanpa batas")}
          </dd>
        </div>
      </dl>
      {bot && (
        <Field label="Mode percakapan" hint={CHAT_MODES.find(({ id }) => id === conversation.mode)?.hint}>
          {(props) => (
            <select {...props} value={conversation.mode} onChange={(event) => onChangeMode(event.target.value)} className={inputClass}>
              {CHAT_MODES.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          )}
        </Field>
      )}
      {!simulated && !isHiddenPhone(conversation.phone) && (
        <Button size="sm" href={whatsappLink(conversation.phone, "")}>Buka di WhatsApp</Button>
      )}
      <form onSubmit={save} className="grid gap-2 border-t border-dash-line pt-4">
        <Field label="Catatan internal" hint="Hanya terlihat oleh admin.">
          {(props) => <textarea {...props} rows={4} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} className={`${inputClass} py-2.5`} />}
        </Field>
        <Button type="submit" size="sm" variant="green" disabled={!changed || saving} className="justify-self-start">
          {saving ? "Menyimpan…" : "Simpan catatan"}
        </Button>
      </form>
    </aside>
  );
}
