import { NavLink } from "react-router-dom";
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { getInitials } from "../../utils/initials";
import logoUrl from "../../assets/icons/logo_main.png";

const focusRing = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-dash-focus";
const footerButton = `flex min-h-10 items-center gap-2.5 rounded-lg p-2.5 text-[13px] text-white hover:bg-white/10 ${focusRing}`;

// Sidebar Admin. Bentuk dan warnanya disamakan dengan sidebar PIC (pic-sidebar) supaya dua area terasa satu aplikasi.
// Di layar lebar bisa dikecilkan jadi ikon saja, di HP dan tablet jadi laci. Laci yang tertutup dibuat invisible,
// bukan cuma digeser keluar layar, supaya tombol Tab dan pembaca layar tidak masuk ke menu yang tidak terlihat.
export default function AppSidebar({
  roleLabel, groupLabel, items, userName, onLogout, collapsed, onToggleCollapsed, mobileOpen, onCloseMobile, mascot,
}) {
  const narrow = collapsed && !mobileOpen;

  return (
    <>
      {mobileOpen && (
        <button type="button" aria-label="Tutup menu" onClick={onCloseMobile} className="fixed inset-0 z-30 bg-dash-sidebar/45 lg:hidden" />
      )}
      <aside
        aria-label="Menu utama"
        className={`fixed inset-y-0 left-0 z-40 flex w-[17rem] shrink-0 flex-col overflow-x-hidden overflow-y-auto border-r-[5px] border-dash-accent bg-dash-sidebar py-6 text-white transition-[transform,visibility] lg:visible lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:translate-x-0 lg:transition-[width] ${mobileOpen ? "translate-x-0" : "-translate-x-full max-lg:invisible"} ${narrow ? "px-3 lg:w-[5.25rem]" : "px-4 lg:w-[16.25rem]"}`}
      >
        <button type="button" onClick={onCloseMobile} aria-label="Tutup menu" className={`absolute top-3 right-3 rounded-lg p-1.5 text-white/80 hover:bg-white/10 lg:hidden ${focusRing}`}>
          <X aria-hidden="true" className="size-5" />
        </button>

        <div className={`mb-6 flex items-center gap-2.5 ${narrow ? "justify-center" : ""}`}>
          <img src={logoUrl} alt="" width="44" height="44" className="size-11 shrink-0 rounded-full border-2 border-dash-accent object-cover" />
          {!narrow && (
            <div className="min-w-0">
              <p className="font-heading text-[19px] leading-tight font-extrabold">Sambal Joelid</p>
              <p className="mt-0.5 text-xs text-dash-side-text">Halaman {roleLabel}</p>
            </div>
          )}
        </div>

        {narrow ? (
          <span title={userName} aria-hidden="true" className="mx-auto grid size-10 place-items-center rounded-full bg-white/10 text-sm font-bold">
            {getInitials(userName)}
          </span>
        ) : (
          <div className="flex flex-col gap-1.5 rounded-xl border border-white/15 bg-white/10 p-3.5">
            <span className="text-xs text-dash-side-text">Masuk sebagai</span>
            <strong className="font-heading text-lg leading-snug font-extrabold break-words">{userName}</strong>
            <small className="text-xs text-dash-side-text">{roleLabel}</small>
          </div>
        )}

        <nav aria-label={groupLabel} className="mt-6">
          {!narrow && <p className="mb-3 text-[11px] font-bold tracking-[0.5px] text-dash-side-text uppercase">{groupLabel}</p>}
          <ul className="flex flex-col gap-[7px]">
            {items.map(({ to, label, hint, icon: Icon, badge }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  title={narrow ? label : undefined}
                  onClick={onCloseMobile}
                  className={({ isActive }) => `relative flex min-h-13 items-center gap-3 rounded-[10px] py-2.5 transition-colors ${focusRing} ${narrow ? "justify-center px-0" : "px-3"} ${isActive
                    ? "bg-dash-accent text-dash-on-accent shadow-ledge-yellow"
                    : "text-white/90 hover:bg-white/12"}`}
                >
                  {({ isActive }) => (
                    <>
                      <span aria-hidden="true" className={`grid size-7.5 shrink-0 place-items-center rounded-full ${isActive ? "bg-dash-sidebar text-white" : "bg-white/12"}`}>
                        <Icon className="size-4" />
                      </span>
                      {narrow ? <span className="sr-only">{label}</span> : (
                        <span className="min-w-0 flex-1">
                          <strong className="block text-sm leading-snug font-bold">{label}</strong>
                          {hint && <small className="mt-[3px] block text-xs">{hint}</small>}
                        </span>
                      )}
                      {badge > 0 && (
                        <span className={`grid min-w-5 place-items-center rounded-full bg-dash-danger px-1.5 text-[11px] font-bold text-white tabular ${narrow ? "absolute top-1 right-2" : ""}`}>
                          <span className="sr-only">, perlu dibalas:</span>{" "}{badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <footer className="relative mt-auto flex flex-col gap-1.5 border-t border-white/20 pt-5">
          {!narrow && mascot}
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={narrow ? "Lebarkan menu" : undefined}
            className={`hidden lg:flex ${footerButton} ${narrow ? "justify-center" : ""}`}
          >
            {narrow ? <PanelLeftOpen aria-hidden="true" className="size-[17px]" /> : <PanelLeftClose aria-hidden="true" className="size-[17px]" />}
            {!narrow && "Kecilkan menu"}
          </button>
          <button type="button" onClick={onLogout} aria-label={narrow ? "Keluar" : undefined} className={`${footerButton} ${narrow ? "justify-center" : ""}`}>
            <LogOut aria-hidden="true" className="size-[17px]" />
            {!narrow && "Keluar"}
          </button>
        </footer>
      </aside>
    </>
  );
}
