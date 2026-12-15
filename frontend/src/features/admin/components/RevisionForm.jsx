import { useState } from "react";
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
    <form onSubmit={handleSubmit} className="mt-4 grid gap-2 border-t border-stone-200 pt-4">
      <label htmlFor="revision-note" className="font-semibold">Yang harus diperbaiki</label>
      <textarea
        id="revision-note"
        rows={3}
        maxLength={500}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby="revision-hint"
        placeholder="Contoh: nota gas belum cocok dengan pengeluaran"
        className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 focus-visible:outline-2 focus-visible:outline-green-joelid"
      />
      <p id="revision-hint" className="text-[0.9em] text-stone-600">
        Laporannya terbuka lagi untuk PIC, dan catatan ini tampil di halaman laporan mereka.
      </p>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <button type="submit" disabled={sending} className="justify-self-end rounded-md bg-green-joelid px-4 py-2.5 font-semibold text-white hover:bg-arang focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-joelid disabled:bg-stone-100 disabled:text-stone-500">
        {sending ? "Mengirim…" : "Minta revisi"}
      </button>
    </form>
  );
}
