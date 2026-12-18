const TONES = {
  green: "bg-pill-green-bg text-pill-green",
  yellow: "bg-pill-yellow-bg text-pill-yellow",
  red: "bg-pill-red-bg text-pill-red",
  blue: "bg-pill-blue-bg text-pill-blue",
  grey: "bg-pill-grey-bg text-pill-grey",
};

export default function StatCard({ icon: Icon, tone = "green", label, value, note, children }) {
  return (
    <section className="flex min-w-0 items-start gap-4 rounded-2xl border border-dash-line bg-dash-card p-5 shadow-ledge">
      <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-full ${TONES[tone]}`}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-sans text-[13px] font-semibold text-dash-muted">{label}</h2>
        <p className="mt-1 font-heading text-xl leading-tight font-extrabold break-words text-dash-ink 2xl:text-2xl">{value}</p>
        {note && <p className="mt-1 text-xs text-dash-muted">{note}</p>}
        {children}
      </div>
    </section>
  );
}
