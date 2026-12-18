const SECTION_LINKS = [
  { letter: "A", label: "Pesanan pelanggan", id: "pesanan" },
  { letter: "B", label: "Stok akhir", id: "stok" },
  { letter: "C", label: "Pemasukan", id: "pemasukan" },
  { letter: "D", label: "Pengeluaran", id: "pengeluaran" },
];

// Tombol lompat ke bagian A-D, tampil di banner langkah Closing.
export default function ClosingSectionLinks() {
  return (
    <nav className="pic-section-navigation" aria-label="Bagian Closing">
      {SECTION_LINKS.map((section) => (
        <a href={`#${section.id}`} key={section.id}>
          <span>{section.letter}</span>
          {section.label}
        </a>
      ))}
    </nav>
  );
}
