// Komponen presentasional khusus landing page.
// Edit bentuk/ikon di sini. Teks FAQ dan cerita usaha ada di src/data, menu dan cabang diambil dari API.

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

export function ChiliIllustration() {
  return (
    <svg
      className="chili-illustration"
      viewBox="0 0 260 260"
      role="img"
      aria-label="Ilustrasi cabai merah Sambal Joelid"
    >
      <ellipse cx="130" cy="226" rx="76" ry="10" fill="#d8d2b9" opacity=".42" />
      <path
        d="M177 43c-2-15 7-28 20-33 10-4 20 0 24 7-9 1-13 6-16 14-5 11-14 17-28 17"
        fill="#087437"
      />
      <path
        d="M174 43c-7-9-6-20 0-27 4-5 10-7 17-6-5 7-5 13-3 19 2 7-3 13-14 14"
        fill="#0b8a45"
      />
      <path
        d="M178 47c-18-9-35-4-47 16-12 19-17 43-36 66-18 22-37 35-45 53-5 12 0 20 14 18 34-5 78-31 103-60 27-31 39-66 32-84-4-7-11-10-21-9Z"
        fill="#d91f1f"
      />
      <path
        d="M158 68c-8 31-31 64-63 87"
        fill="none"
        stroke="#ff7770"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M177 47c-8-5-16-5-24-1"
        fill="none"
        stroke="#075c2c"
        strokeWidth="8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ArrowRightIcon({ diagonal = false, size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      {diagonal ? (
        <path
          d="M7 17 17 7M7 7h10v10"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M4 12h15m-6-6 6 6-6 6"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function PinIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

export function SearchIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
      <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function PlusIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function HistoryIcon({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M5.5 15.5a10.5 10.5 0 1 1 2.7 7.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M5 8.5v7h7M16 10.5V16l4 2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MenuDishIcon({ emoji }) {
  return (
    <span className="menu-dish-icon" aria-hidden="true">
      <span>{emoji}</span>
    </span>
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

// Notifikasi sementara untuk aksi yang belum terhubung ke API.
export function Toast({ message, onClose }) {
  if (!message) return null;

  return (
    <div className="site-toast" role="status" aria-live="polite">
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Tutup pemberitahuan">
        ×
      </button>
    </div>
  );
}
