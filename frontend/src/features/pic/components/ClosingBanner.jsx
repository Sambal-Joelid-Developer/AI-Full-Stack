import { CheckCircle2, Info } from "lucide-react";

const SECTION_LINKS = [
  { letter: "A", label: "Pesanan pelanggan", id: "pesanan" },
  { letter: "B", label: "Stok akhir", id: "stok" },
  { letter: "C", label: "Pemasukan", id: "pemasukan" },
  { letter: "D", label: "Pengeluaran", id: "pengeluaran" },
];

export default function ClosingBanner({ showMock, showDetails, saveStatus, hasUnsavedChanges }) {
  return (
    <header className="pic-closing-banner">
      <div className="pic-banner-content">
        <span className="pic-banner-eyebrow">
          Langkah 3 dari 4
        </span>

        <h1>Closing</h1>

        <p>
          Isi saat toko tutup. Pemakaian stok dihitung
          otomatis dari pesanan.
        </p>
      </div>

      <div className="pic-banner-info">
        {showMock && (
          <span className="pic-demo-label">
            <Info size={16} />
            Angka di halaman ini contoh
          </span>
        )}

        {showDetails && (
          <span className="pic-save-status" role="status">
            {hasUnsavedChanges ? (
              <Info size={16} />
            ) : (
              <CheckCircle2 size={16} />
            )}

            {saveStatus}
          </span>
        )}
      </div>

      {showDetails && (
        <nav
          className="pic-section-navigation"
          aria-label="Bagian Closing"
        >
          {SECTION_LINKS.map((section) => (
            <a
              href={`#${section.id}`}
              key={section.id}
            >
              <span>{section.letter}</span>
              {section.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
