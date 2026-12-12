import { NavLink, useNavigate } from "react-router-dom";
import SidebarMascot from "../../../components/mascot/SidebarMascot";

const NAV_ITEMS = [
  { label: "Dashboard" },
  { label: "Daftar Laporan", to: "/admin/reports" },
  { label: "Rekap Laporan" },
  { label: "Prediksi & Rekomendasi", to: "/admin/forecast" },
  { label: "Cabang & Akun", accountQueue: true },
];

export default function AdminLayout({ children, adminName, showMock, showMascot = true }) {
  const navigate = useNavigate();

  function logout() {
    localStorage.removeItem("sj_token");
    localStorage.removeItem("sj_user");
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-dvh bg-grey-nasi font-mono text-[clamp(0.6875rem,0.88vw,0.8125rem)] text-arang md:grid md:grid-cols-[clamp(11rem,17.5vw,15.75rem)_minmax(0,1fr)]">
      <aside className="relative isolate flex flex-col gap-4 overflow-hidden border-b-4 border-yellow-joelid bg-linear-to-br from-green-joelid to-arang px-3 py-4 text-white md:sticky md:top-0 md:h-dvh md:overflow-y-auto md:border-r-4 md:border-b-0 md:px-[clamp(0.75rem,1.25vw,1.125rem)] md:pt-[clamp(1rem,1.9vw,1.75rem)]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 top-[7%] -z-10 aspect-square w-36 rounded-full border-18 border-yellow-joelid/8 md:w-[80%]" />
        <div aria-hidden="true" className="pointer-events-none absolute -left-[36%] bottom-[5%] -z-10 hidden aspect-square w-[115%] rounded-full border-[clamp(1.25rem,2.4vw,2.25rem)] border-yellow-joelid/6 md:block" />

        <header className="flex items-center gap-2 px-1">
          <img src="/logo_main.png" alt="Sambal Joelid" className="size-[clamp(2rem,3.2vw,2.875rem)] shrink-0 rounded-full border-2 border-yellow-joelid object-contain shadow-sm" />
          <p className="text-[0.85em] leading-tight text-white/80">Admin Pusat · 4 cabang</p>
        </header>

        <nav aria-label="Menu Admin Pusat">
          <ul className="flex flex-wrap gap-1.5 text-[0.88em] md:flex-col md:gap-1">
            {NAV_ITEMS.map(({ label, to, accountQueue }) => (
              <li key={label}>
                {to ? (
                  <NavLink to={to} end className={({ isActive }) =>
                    `flex min-h-9 items-center rounded-md px-2.5 py-2 ${isActive
                      ? "bg-yellow-joelid font-semibold text-arang shadow-[0_3px_0_var(--color-yellow-600)]"
                      : "hover:bg-white/10"}`
                  }>
                    {label}
                  </NavLink>
                ) : (
                  <span aria-disabled="true" className="flex min-h-8 items-center gap-2 rounded-md px-2.5 py-2">
                    <span className={accountQueue ? undefined : "whitespace-nowrap"}>{label}</span>
                    {accountQueue && showMock && (
                      <span className="rounded-md bg-red-cabai px-1.5 py-1 text-[0.8em] leading-tight">2 menunggu</span>
                    )}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <footer className="relative mt-auto flex items-center justify-between gap-2 border-t border-white/15 px-1 pt-3">
          {showMascot && <SidebarMascot />}
          <div className="flex min-w-0 items-center gap-2">
            <span aria-hidden="true" className="grid size-6.5 shrink-0 place-items-center rounded-full bg-yellow-joelid font-bold text-arang">
              {adminName.charAt(0).toLocaleUpperCase("id-ID")}
            </span>
            <p className="min-w-0 text-[0.85em] leading-tight">
              <span className="block truncate font-semibold" title={adminName}>{adminName}</span>
              <span className="whitespace-nowrap text-white/80">Admin Pusat</span>
            </p>
          </div>
          <button type="button" onClick={logout} className="shrink-0 rounded px-1 py-1 text-[0.9em] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-yellow-joelid">
            Keluar
          </button>
        </footer>
      </aside>

      <main className="min-w-0 space-y-4 bg-[radial-gradient(var(--color-stone-300)_0.55px,transparent_0.75px)] px-[clamp(0.875rem,2.8vw,2.5rem)] py-[clamp(1rem,2.1vw,1.875rem)] [background-size:13px_13px]">
        {children}
      </main>
    </div>
  );
}
