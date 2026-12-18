// Potongan kecil yang dipakai beberapa section landing page: logo, judul section, dan titik maskot.
// Teks FAQ dan cerita usaha ada di src/data, menu dan cabang diambil dari API.

import logoUrl from "../../../assets/icons/logo_main.png";

export function BrandMark({ compact = false, light = false }) {
  return (
    <a
      className={`brand-mark${compact ? " brand-mark--compact" : ""}${light ? " brand-mark--light" : ""}`}
      href="#beranda"
      aria-label="Sambal Joelid — kembali ke beranda"
    >
      <img src={logoUrl} alt="" />
      {!compact && <span>Sambal Joelid</span>}
    </a>
  );
}

// Heading standar untuk menjaga gaya judul antar-section tetap konsisten.
function SectionEyebrow({ children }) {
  return <p className="section-eyebrow">{children}</p>;
}

export function SectionHeading({ eyebrow, title, description, className = "" }) {
  return (
    <div className={`section-heading ${className}`}>
      {eyebrow && <SectionEyebrow>{eyebrow}</SectionEyebrow>}
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

// Titik pijakan maskot cabai di sebuah section (dibaca oleh ScrollBuddy, hanya aktif di desktop).
export function BuddySpot({ name }) {
  return <span className={`buddy-spot buddy-spot--${name}`} data-buddy-spot={name} aria-hidden="true" />;
}
