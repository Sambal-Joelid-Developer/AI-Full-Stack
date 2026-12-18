import { ChevronLeft, ChevronRight } from "lucide-react";

const roundButton = "grid size-9 place-items-center rounded-full text-sm font-semibold focus-visible:outline-2 focus-visible:outline-dash-green disabled:opacity-40";

// Nomor halaman berbentuk bulat. Kalau halamannya banyak, yang jauh dari halaman aktif diringkas jadi titik-titik.
function getPages(page, pageCount) {
  const pages = [...new Set([1, page - 1, page, page + 1, pageCount])]
    .filter((number) => number >= 1 && number <= pageCount)
    .sort((first, second) => first - second);
  return pages.flatMap((number, index) => (index && number - pages[index - 1] > 1 ? ["…", number] : [number]));
}

export default function Pagination({ label, page, pageCount, onChange, summary }) {
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-dash-muted">
      <p aria-live="polite">{summary}</p>
      {pageCount > 1 && (
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Halaman sebelumnya" disabled={page === 1} onClick={() => onChange(page - 1)} className={`${roundButton} hover:bg-dash-head`}>
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
          {getPages(page, pageCount).map((number, index) => (number === "…" ? (
            <span key={`jeda-${index}`} aria-hidden="true" className="px-1">…</span>
          ) : (
            <button
              key={number}
              type="button"
              aria-current={number === page ? "page" : undefined}
              aria-label={`Halaman ${number}`}
              onClick={() => onChange(number)}
              className={`${roundButton} ${number === page ? "bg-dash-accent text-dash-on-accent shadow-press-yellow" : "text-dash-ink hover:bg-dash-head"}`}
            >
              {number}
            </button>
          )))}
          <button type="button" aria-label="Halaman berikutnya" disabled={page === pageCount} onClick={() => onChange(page + 1)} className={`${roundButton} hover:bg-dash-head`}>
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}
    </nav>
  );
}
