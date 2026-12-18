import { useId } from "react";

const fieldBase = "min-w-0 rounded-xl border border-dash-line bg-dash-head/70 px-3.5 text-sm text-dash-ink placeholder:text-dash-muted/80 focus:border-dash-green focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-dash-green/25 aria-invalid:border-dash-danger disabled:opacity-60";

export const inputClass = `min-h-11 w-full ${fieldBase}`;
// Untuk isian kecil di samping judul halaman (tanggal, pilihan cabang).
export const compactInputClass = `min-h-10 w-auto ${fieldBase}`;

// Label tebal kecil di atas isian. Pesan salah ditautkan ke isiannya supaya terbaca pembaca layar.
export default function Field({ label, required, hint, error, className = "", children }) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`grid min-w-0 content-start gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[13px] font-semibold text-dash-ink">
        {label}
        {required && <span aria-hidden="true" className="text-dash-danger"> *</span>}
      </label>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined, required })}
      {hint && <p id={`${id}-hint`} className="text-xs text-dash-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-xs font-medium text-dash-danger">{error}</p>}
    </div>
  );
}
