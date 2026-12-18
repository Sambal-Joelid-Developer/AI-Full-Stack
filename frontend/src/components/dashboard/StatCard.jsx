const TONES = {
  green: "bg-pill-green-bg text-pill-green",
  yellow: "bg-pill-yellow-bg text-pill-yellow",
  red: "bg-pill-red-bg text-pill-red",
  blue: "bg-pill-blue-bg text-pill-blue",
  grey: "bg-pill-grey-bg text-pill-grey",
};

// Kartu yang sempit (empat sejajar di laptop) dibuat lebih rapat lewat container query, dan kalau masih sempit
// ikonnya pindah ke atas, supaya angka seperti "Rp 28.163.000" tetap satu baris.
export default function StatCard({ icon: Icon, tone = "green", label, value, note, children }) {
  return (
    <section className="@container min-w-0 rounded-2xl border border-dash-line bg-dash-card shadow-ledge">
      <div className="flex items-start gap-4 p-5 @max-[16rem]:gap-3 @max-[16rem]:p-4 @max-[14.5rem]:flex-col">
        <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-full @max-[16rem]:size-10 ${TONES[tone]}`}>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-sans text-[13px] font-semibold text-dash-muted">{label}</h2>
          <p className="mt-1 font-heading text-xl leading-tight font-extrabold break-words text-dash-ink 2xl:text-2xl">{value}</p>
          {note && <p className="mt-1 text-xs text-dash-muted">{note}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}
