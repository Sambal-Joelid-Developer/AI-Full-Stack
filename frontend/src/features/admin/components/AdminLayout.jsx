import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ClipboardList, FileSpreadsheet, LayoutDashboard, Menu, MessageCircle, Store, TrendingUp,
} from "lucide-react";
import AppSidebar from "../../../components/dashboard/AppSidebar";
import ToastProvider from "../../../components/dashboard/Toast";
import SidebarMascot from "../../../components/mascot/SidebarMascot";
import useApi from "../../../hooks/useApi";
import { getInbox } from "../../../services/adminApi";
import { clearSession, getSession } from "../../../utils/session";

const COLLAPSED_KEY = "sj_sidebar_collapsed";
const INBOX_PATH = "/admin/whatsapp";
// Di halaman WhatsApp pesan dicek tiap 3 detik. Di halaman lain cukup untuk angka di menu.
const FAST_REFRESH = 3000;
const SLOW_REFRESH = 20000;

const NAV_ITEMS = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/reports", label: "Daftar Laporan", icon: ClipboardList },
  { to: "/admin/recap", label: "Rekap Laporan", icon: FileSpreadsheet },
  { to: "/admin/forecast", label: "Prediksi & Rekomendasi", icon: TrendingUp },
  { to: "/admin/accounts", label: "Cabang & Akun", icon: Store },
  { to: INBOX_PATH, label: "WhatsApp", icon: MessageCircle },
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
        <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-dash-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <button type="button" onClick={() => setMobileOpen(true)} aria-label="Buka menu" className="relative rounded-lg p-2 hover:bg-dash-head focus-visible:outline-2 focus-visible:outline-dash-green">
            <Menu aria-hidden="true" className="size-5" />
            {waiting > 0 && <span aria-hidden="true" className="absolute top-1.5 right-1.5 size-2 rounded-full bg-dash-danger" />}
          </button>
          <img src="/logo_main.png" alt="" width="32" height="32" className="size-8 rounded-full" />
          <p className="font-bold">Admin Pusat</p>
        </div>

        <AppSidebar
          roleLabel="ADMIN PUSAT"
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

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet context={{ adminName, inbox }} />
        </main>
      </div>
    </ToastProvider>
  );
}
