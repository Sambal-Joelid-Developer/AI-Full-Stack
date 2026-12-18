import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import Button from "./Button";

// Form tambah/ubah di tengah layar. Tombol Esc dan Batal sama-sama menutup tanpa menyimpan.
export default function FormModal({
  title, description, submitLabel = "Simpan", busy, error, onSubmit, onClose, width = "34rem", children, footer,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit?.(event);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => { if (busy) event.preventDefault(); }}
      className="dash dash-dialog m-auto max-h-[92dvh] overflow-y-auto rounded-2xl border border-dash-line bg-white p-0 text-dash-ink shadow-xl"
      style={{ width: `min(${width}, calc(100% - 2rem))` }}
    >
      <form onSubmit={handleSubmit} noValidate>
        <header className="flex items-start justify-between gap-4 px-6 pt-6">
          <div>
            <h2 id={titleId} className="text-lg font-extrabold">{title}</h2>
            {description && <p className="mt-1 text-sm text-dash-muted">{description}</p>}
          </div>
          <button type="button" aria-label="Tutup" disabled={busy} onClick={() => dialogRef.current.close()} className="-mt-1 -mr-2 rounded-lg p-2 text-dash-muted hover:bg-dash-head focus-visible:outline-2 focus-visible:outline-dash-green">
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>
        <div className="grid gap-4 px-6 py-5">
          {children}
          {error && <p role="alert" className="rounded-xl bg-pill-red-bg px-3.5 py-2.5 text-sm text-pill-red">{error}</p>}
        </div>
        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-dash-line px-6 py-4">
          {footer ?? (
            <>
              <Button disabled={busy} onClick={() => dialogRef.current.close()}>Batal</Button>
              {onSubmit && <Button type="submit" variant="primary" disabled={busy}>{busy ? "Menyimpan…" : submitLabel}</Button>}
            </>
          )}
        </footer>
      </form>
    </dialog>
  );
}
