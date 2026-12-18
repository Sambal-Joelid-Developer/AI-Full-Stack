import { useState } from "react";
import Button from "../../../components/dashboard/Button";
import Field, { inputClass } from "../../../components/dashboard/Field";
import { requestReportRevision } from "../../../services/adminReportsService";

export default function RevisionForm({ reportId, onSent }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!note.trim()) {
      setError("Tulis dulu apa yang harus diperbaiki PIC.");
      return;
    }

    setError(null);
    setSending(true);
    try {
      onSent(await requestReportRevision({ id: reportId, note: note.trim() }));
    } catch (requestError) {
      setError(requestError.message);
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-3">
      <Field label="Yang harus diperbaiki" hint="Laporan terbuka lagi untuk PIC, dan catatan ini tampil di halaman laporan mereka.">
        {(props) => (
          <textarea
            {...props}
            rows={4}
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-invalid={error ? true : undefined}
            placeholder="Contoh: nota gas belum cocok dengan pengeluaran"
            className={`${inputClass} py-2.5`}
          />
        )}
      </Field>
      {error && <p role="alert" className="text-sm font-medium text-dash-danger">{error}</p>}
      <Button type="submit" variant="primary" disabled={sending} className="justify-self-end">
        {sending ? "Mengirim…" : "Minta revisi"}
      </Button>
    </form>
  );
}
