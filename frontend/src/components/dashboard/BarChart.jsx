// Grafik batang sederhana tanpa pustaka tambahan, supaya ringan di HP.
// data: [{ key, label, value, tone: "actual" | "forecast" | "muted", detail }]. Nilai null digambar kosong.
const TONES = {
  actual: "bg-chart-actual",
  forecast: "bg-chart-forecast",
  muted: "bg-dash-line",
};

export default function BarChart({ label, data, format, height = 180, minWidth }) {
  const ceiling = Math.max(...data.map(({ value }) => value ?? 0), 0) || 1;
  const ticks = [1, 0.5, 0].map((part) => ceiling * part);

  return (
    <figure aria-label={label} className="m-0">
      <div className="overflow-x-auto pb-1">
        <div className="grid grid-cols-[auto_1fr] gap-x-3" style={{ minWidth }}>
          <div aria-hidden="true" className="flex flex-col justify-between text-right text-[11px] text-dash-muted tabular" style={{ height }}>
            {ticks.map((tick) => <span key={tick} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">{format(tick, true)}</span>)}
          </div>
          <ol className="relative flex items-end gap-[2px] border-b border-dash-line" style={{ height }}>
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 border-t border-dash-line" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dash-line" />
            {data.map(({ key, label: barLabel, value, tone = "actual", detail }) => (
              <li key={key} className="group relative flex h-full flex-1 items-end justify-center">
                <span className="sr-only">{barLabel}: {value === null ? "belum ada data" : format(value)}{detail ? `, ${detail}` : ""}</span>
                {value !== null && (
                  <span
                    aria-hidden="true"
                    className={`w-full max-w-6 rounded-t-[4px] transition group-hover:brightness-110 ${TONES[tone]}`}
                    style={{ height: `${Math.max((value / ceiling) * 100, value > 0 ? 1.5 : 0)}%` }}
                  />
                )}
                <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-dash-ink px-2.5 py-1.5 text-center text-xs whitespace-nowrap text-white shadow group-hover:block">
                  <strong className="block tabular">{value === null ? "Belum ada" : format(value)}</strong>
                  {barLabel}{detail ? ` · ${detail}` : ""}
                </span>
              </li>
            ))}
          </ol>
          <span />
          <ol aria-hidden="true" className="mt-2 flex gap-[2px] text-center text-[11px] text-dash-muted">
            {data.map(({ key, short }) => <li key={key} className="flex-1 truncate">{short}</li>)}
          </ol>
        </div>
      </div>
    </figure>
  );
}
