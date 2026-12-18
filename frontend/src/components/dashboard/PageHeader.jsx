import { ChevronLeft } from "lucide-react";
import Button from "./Button";

// Judul halaman berupa banner hijau, sama dengan banner Closing di halaman PIC.
// compact untuk halaman yang isinya perlu tinggi layar penuh (WhatsApp).
export default function PageHeader({ title, description, actions, back, breadcrumb, compact = false }) {
  return (
    <header className={`dash-banner mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 rounded-[20px] border border-dash-banner-edge bg-dash-green text-white shadow-ledge-banner ${compact ? "px-5 py-5 sm:px-7" : "px-5 py-6 sm:p-8"}`}>
      <div className="min-w-0">
        {back && (
          <Button to={back.to} size="sm" icon={ChevronLeft} className="mb-4 pl-2">{back.label ?? "Kembali"}</Button>
        )}
        {breadcrumb && (
          <nav aria-label="Posisi halaman" className="mb-1 text-[13px] font-bold text-dash-accent">
            {breadcrumb.join(" / ")}
          </nav>
        )}
        <h1 className={`leading-tight font-extrabold ${compact ? "text-[26px] sm:text-[30px]" : "text-[28px] sm:text-[clamp(30px,3.6vw,40px)]"}`}>{title}</h1>
        {description && <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-dash-banner-text">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
