import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ClipboardList, FileSpreadsheet, LayoutDashboard, Menu, MessageCircle, Store, TrendingUp, UtensilsCrossed,
} from "lucide-react";
import AppSidebar from "../../../components/dashboard/AppSidebar";
import ToastProvider from "../../../components/dashboard/Toast";
import SidebarMascot from "../../../components/mascot/SidebarMascot";
import useApi from "../../../hooks/useApi";
import { getInbox } from "../../../services/adminApi";
import { clearSession, getSession } from "../../../utils/session";
import logoUrl from "../../../assets/icons/logo_main.png";

const COLLAPSED_KEY = "sj_sidebar_collapsed";
const INBOX_PATH = "/admin/whatsapp";
// Di halaman WhatsApp pesan dicek tiap 3 detik. Di halaman lain cukup untuk angka di menu.
const FAST_REFRESH = 3000;
const SLOW_REFRESH = 20000;

const NAV_ITEMS = [
  { to: "/admin/dashboard", label: "Dashboard", hint: "Ringkasan hari ini", icon: LayoutDashboard },
  { to: "/admin/reports", label: "Daftar Laporan", hint: "Laporan tiap cabang", icon: ClipboardList },
  { to: "/admin/recap", label: "Rekap Laporan", hint: "Total dan file Excel", icon: FileSpreadsheet },
  { to: "/admin/forecast", label: "Prediksi & Rekomendasi", hint: "Stok untuk besok", icon: TrendingUp },
  { to: "/admin/menu", label: "Menu Cabang", hint: "Menu & harga tiap cabang", icon: UtensilsCrossed },
  { to: "/admin/accounts", label: "Cabang & Akun", hint: "Cabang dan akun PIC", icon: Store },
  { to: INBOX_PATH, label: "WhatsApp", hint: "Chat pelanggan", icon: MessageCircle },
];

// Induk semua halaman Admin. Isi inbox diambil di sini supaya angka di menu ikut terbarui di halaman mana pun.
export default function AdminLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [adminName] = useState(() => getSession()?.user?.nama_lengkap?.trim() || "Admin Pusat");
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === "1");
  const [mobileOpen, setMobileOpen] = useState(false);
  const onInbox = pathname.startsWith(INBOX_PATH);
  const inbox = useApi(getInbox, { interval: onInbox ? FAST_REFRESH : SLOW_REFRESH });
  const waiting = inbox.data?.conversations.filter(({ needsReply }) => needsReply).length ?? 0;

  useEffect(() => {
    document.title = `${waiting ? `(${waiting}) ` : ""}Admin Sambal Joelid`;
  }, [waiting]);

  function toggleCollapsed() {
    setCollapsed((value) => {
      localStorage.setItem(COLLAPSED_KEY, value ? "0" : "1");
      return !value;
    });
  }

  function logout() {
    clearSession();
    navigate("/login", { replace: true });
  }

  const items = NAV_ITEMS.map((item) => (item.to === INBOX_PATH ? { ...item, badge: waiting } : item));

  return (
    <ToastProvider>
      <div className="dash min-h-dvh bg-dash-bg text-dash-ink lg:flex">
        {/* Di HP bilah atas berwarna sama dengan sidebar PIC versi HP. */}
        <div className="sticky top-0 z-20 flex items-center gap-3 border-b-[5px] border-dash-accent bg-dash-sidebar px-4 py-3 text-white lg:hidden">
          <button type="button" onClick={() => setMobileOpen(true)} aria-label="Buka menu" className="relative rounded-lg p-2 hover:bg-white/10 focus-visible:outline-3 focus-visible:outline-dash-focus">
            <Menu aria-hidden="true" className="size-5" />
            {waiting > 0 && <span aria-hidden="true" className="absolute top-1.5 right-1.5 size-2.5 rounded-full border-2 border-dash-sidebar bg-dash-danger" />}
          </button>
          <img src={logoUrl} alt="" width="36" height="36" className="size-9 rounded-full border-2 border-dash-accent object-cover" />
          <p className="leading-tight">
            <span className="block font-heading font-extrabold">Sambal Joelid</span>
            <span className="text-xs text-dash-side-text">Halaman Admin Pusat</span>
          </p>
        </div>

        <AppSidebar
          roleLabel="Admin Pusat"
          groupLabel="Menu Admin"
          items={items}
          userName={adminName}
          onLogout={logout}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          mascot={<SidebarMascot />}
        />

        <main className="min-w-0 flex-1 px-3.5 pt-5 pb-10 sm:px-6 lg:px-[clamp(18px,3vw,44px)] lg:pt-7 lg:pb-15">
          <Outlet context={{ adminName, inbox }} />
        </main>
      </div>
    </ToastProvider>
  );
}
