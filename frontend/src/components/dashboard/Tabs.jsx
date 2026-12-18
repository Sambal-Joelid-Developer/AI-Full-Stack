// Tab penyaring. Tab aktif berwarna aksen dengan garis bawah.
export default function Tabs({ label, tabs, value, onChange, compact = false }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-dash-line">
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(tab.id)}
            className={`-mb-px flex shrink-0 items-center border-b-2 font-semibold ${compact ? "gap-1.5 px-2 py-2 text-[13px]" : "gap-2 px-3 py-2.5 text-sm"} whitespace-nowrap focus-visible:outline-2 focus-visible:outline-dash-green ${active
              ? "border-dash-accent text-dash-ink"
              : "border-transparent text-dash-muted hover:text-dash-ink"}`}
          >
            {tab.label}
            {tab.count !== undefined && " "}
            {tab.count !== undefined && (
              <span className={`rounded-full px-1.5 py-0.5 text-[11px] tabular ${active ? "bg-dash-accent text-dash-on-accent" : "bg-dash-head text-dash-muted"}`}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
