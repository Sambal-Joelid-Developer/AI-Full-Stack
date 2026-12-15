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
