const TONES = {
  actual: "bg-chart-actual",
  forecast: "bg-chart-forecast",
  muted: "bg-dash-line",
};

export default function ChartLegend({ items }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-dash-muted">
      {items.map(({ tone, label }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-2.5 rounded-[3px] ${TONES[tone]}`} />
          {label}
        </li>
      ))}
    </ul>
  );
}
