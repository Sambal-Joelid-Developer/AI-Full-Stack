import { useLayoutEffect, useRef } from "react";
import usePicReport from "../../../hooks/usePicReport";

// Pembungkus isian laporan. Semua input di dalamnya ikut mati setelah laporan terkirim.
export function ReportFields({ className = "pic-sections", children }) {
  const { locked } = usePicReport();

  return <fieldset className={`min-w-0 ${className}`} disabled={locked}>{children}</fieldset>;
}

// Container yang digunakan oleh seluruh section Closing.
export function SectionCard({
  id,
  letter,
  title,
  description,
  children,
}) {
  return (
    <section id={id} className="pic-card">
      <h2 className="pic-section-title">
        <span>{letter}.</span> {title}
      </h2>

      {description && (
        <p className="pic-description">{description}</p>
      )}

      {children}
    </section>
  );
}

// Input angka yang dipakai semua langkah. Angka minus ditolak karena stok dan uang tidak mungkin minus.
export function NumberInput({
  value,
  onChange,
  label,
  className = "pic-input pic-number-input",
  step = "1",
  ...props
}) {
  return (
    <input
      {...props}
      type="number"
      className={className}
      min="0"
      step={step}
      inputMode={step === "1" ? "numeric" : "decimal"}
      value={value ?? ""}
      aria-label={label}
      placeholder="0"
      onChange={(event) => {
        if (!(Number(event.target.value) < 0)) onChange(event.target.value);
      }}
    />
  );
}

function toDigits(value) {
  if (value === "" || value === null || value === undefined) return "";
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(Math.max(0, Math.round(value))) : "";
  }
  return String(value).replace(/\D/g, "").replace(/^0+(?=\d)/, "");
}

function formatRupiah(digits) {
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function findCaretIndex(formatted, targetDigits) {
  if (targetDigits <= 0) return 0;
  let count = 0;
  for (let i = 0; i < formatted.length; i += 1) {
    if (/\d/.test(formatted[i])) count += 1;
    if (count === targetDigits) return i + 1;
  }
  return formatted.length;
}

// Input nominal Rupiah dengan pemisah titik saat diketik; nilai yang disimpan tetap digit murni.
export function RupiahInput({
  value,
  onChange,
  label,
  className = "pic-input pic-number-input",
  placeholder = "0",
  ...props
}) {
  const inputRef = useRef(null);
  const caretDigitsRef = useRef(null);
  const currentDigits = toDigits(value);
  const displayValue = formatRupiah(currentDigits);

  // Jaga posisi kursor saat titik ribuan bertambah atau berkurang di tengah angka.
  useLayoutEffect(() => {
    const input = inputRef.current;
    const targetDigits = caretDigitsRef.current;
    if (!input || targetDigits === null) return;

    caretDigitsRef.current = null;
    if (document.activeElement !== input) return;

    const pos = findCaretIndex(displayValue, targetDigits);
    input.setSelectionRange(pos, pos);
  }, [displayValue]);

  function handleChange(event) {
    const raw = event.target.value;
    const cursorPos = event.target.selectionStart ?? raw.length;
    const digitsBefore = raw.slice(0, cursorPos).replace(/\D/g, "").length;
    const digits = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");

    // Kalau digit tidak berubah (mis. ketik huruf atau hapus titik), kembalikan tampilan dan kursor.
    if (digits === currentDigits) {
      const pos = findCaretIndex(displayValue, digitsBefore);
      event.target.value = displayValue;
      event.target.setSelectionRange(pos, pos);
      caretDigitsRef.current = null;
      return;
    }

    caretDigitsRef.current = digitsBefore;
    onChange(digits);
  }

  return (
    <input
      {...props}
      ref={inputRef}
      type="text"
      className={className}
      inputMode="numeric"
      autoComplete="off"
      value={displayValue}
      aria-label={label}
      placeholder={placeholder}
      onChange={handleChange}
    />
  );
}