export default function Card({ title, description, actions, className = "", bodyClassName = "", children, ...props }) {
  return (
    <section className={`rounded-2xl border border-dash-line bg-dash-card shadow-ledge ${className}`} {...props}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
          <div className="min-w-0">
            {title && <h2 className="text-[17px] leading-snug font-extrabold text-dash-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-[13px] text-dash-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
