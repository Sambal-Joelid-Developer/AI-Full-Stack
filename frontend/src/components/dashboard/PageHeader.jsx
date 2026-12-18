import { ChevronLeft } from "lucide-react";
import Button from "./Button";

export default function PageHeader({ title, description, actions, back, breadcrumb }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Button to={back.to} size="sm" icon={ChevronLeft} className="mb-4 pl-2">{back.label ?? "Kembali"}</Button>
        )}
        {breadcrumb && (
          <nav aria-label="Posisi halaman" className="mb-1 text-[13px] text-dash-muted">
            {breadcrumb.join(" / ")}
          </nav>
        )}
        <h1 className="text-[28px] leading-tight font-bold text-dash-ink sm:text-[32px]">{title}</h1>
        {description && <p className="mt-1 max-w-[65ch] text-sm text-dash-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
