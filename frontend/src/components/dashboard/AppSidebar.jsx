import { NavLink } from "react-router-dom";
import { LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { getInitials } from "../../utils/initials";

// Sidebar dashboard Admin (nanti juga PIC). Di layar lebar bisa dilipat jadi ikon saja, di HP jadi laci.
export default function AppSidebar({
  roleLabel, groupLabel, items, userName, onLogout, collapsed, onToggleCollapsed, mobileOpen, onCloseMobile, mascot,
}) {
  const narrow = collapsed && !mobileOpen;

  return (
    <>
      {mobileOpen && (
        <button type="button" aria-label="Tutup menu" onClick={onCloseMobile} className="fixed inset-0 z-30 bg-dash-sidebar/40 lg:hidden" />
      )}
      <aside
        aria-label="Menu utama"
        className={`fixed inset-y-0 left-0 z-40 flex w-[17rem] shrink-0 flex-col bg-dash-sidebar text-white transition-transform lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:translate-x-0 lg:transition-[width] ${mobileOpen ? "translate-x-0" : "-translate-x-full"} ${narrow ? "lg:w-20" : "lg:w-[16.25rem]"}`}
      >
        <div className={`flex items-center px-4 pt-4 ${narrow ? "justify-center" : "justify-between"}`}>
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={narrow ? "Buka menu" : "Tutup menu"}
            className="hidden items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-dash-accent lg:flex"
          >
            {narrow ? <PanelLeftOpen aria-hidden="true" className="size-5" /> : <PanelLeftClose aria-hidden="true" className="size-5" />}
            {!narrow && "Tutup Menu"}
          </button>
          <button type="button" onClick={onCloseMobile} aria-label="Tutup menu" className="ml-auto rounded-lg p-1.5 text-white/75 hover:bg-white/10 lg:hidden">
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className={`flex items-center gap-3 px-5 pt-5 pb-6 ${narrow ? "justify-center px-0" : ""}`}>
          <img src="/logo_main.png" alt="" width="44" height="44" className="size-11 shrink-0 rounded-full bg-white object-contain p-0.5" />
          {!narrow && (
            <div className="min-w-0">
              <p className="truncate text-[15px] leading-tight font-bold tracking-wide">SAMBAL JOELID</p>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-dash-accent">{roleLabel}</p>
            </div>
          )}
        </div>

        <nav aria-label={groupLabel} className="min-h-0 flex-1 overflow-y-auto px-3">
          {!narrow && (
            <p className="mx-2 mb-2 border-b border-white/15 pb-2 text-[11px] font-semibold tracking-wider text-white/55 uppercase">{groupLabel}</p>
          )}
          <ul className="grid gap-1">
            {items.map(({ to, label, icon: Icon, badge }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  title={narrow ? label : undefined}
                  onClick={onCloseMobile}
                  className={({ isActive }) => `relative flex min-h-11 items-center gap-3 rounded-full text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-dash-accent ${narrow ? "justify-center px-0" : "px-4"} ${isActive
                    ? "bg-dash-accent font-semibold text-dash-on-accent"
                    : "text-white/85 hover:bg-white/10 hover:text-white"}`}
                >
                  <Icon aria-hidden="true" className="size-5 shrink-0" />
                  {narrow ? <span className="sr-only">{label}</span> : <span className="flex-1 truncate">{label}</span>}
                  {badge > 0 && (
                    <span className={`grid min-w-5 place-items-center rounded-full bg-dash-danger px-1.5 text-[11px] font-bold text-white tabular ${narrow ? "absolute top-1 right-3" : ""}`}>
                      <span className="sr-only">, perlu dibalas:</span>{" "}{badge}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <footer className="relative border-t border-white/15 p-4">
          {!narrow && mascot}
          <div className={`flex items-center gap-3 ${narrow ? "justify-center" : ""}`}>
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-dash-accent text-sm font-bold text-dash-on-accent">
              {getInitials(userName)}
            </span>
            {!narrow && (
              <p className="min-w-0 text-sm leading-tight">
                <span className="block truncate font-semibold" title={userName}>{userName}</span>
                <span className="text-xs text-white/65">{roleLabel === "ADMIN PUSAT" ? "Admin Pusat" : "PIC Cabang"}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onLogout}
            aria-label={narrow ? "Keluar" : undefined}
            className={`mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-dash-danger text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dash-accent`}
          >
            <LogOut aria-hidden="true" className="size-4" />
            {!narrow && "Keluar"}
          </button>
        </footer>
      </aside>
    </>
  );
}
