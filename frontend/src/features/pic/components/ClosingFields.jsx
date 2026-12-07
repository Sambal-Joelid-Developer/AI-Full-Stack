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

// Input angka dengan konfigurasi yang dapat digunakan kembali.
export function NumberInput({
  value,
  onChange,
  label,
  step = "1",
  required = false,
}) {
  return (
    <input
      type="number"
      className="pic-input pic-number-input"
      min="0"
      step={step}
      value={value ?? ""}
      required={required}
      aria-label={label}
      placeholder="0"
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
