import { createBrowserRouter, Navigate } from "react-router-dom";
import LandingPage from "../features/landing_page/pages/LandingPage";
import LoginPage from "../features/login_and_register/pages/LoginPage";
import RegisterPage from "../features/login_and_register/pages/RegisterPage";
import ProtectedRoute from "../components/ProtectedRoute";
import AdminLoading from "../features/admin/components/AdminLoading";
import AdminShell from "../features/admin/components/AdminShell";

//PIC Pages
import PicLayout from "../features/pic/components/PicLayout";
import OpeningPage from "../features/pic/pages/OpeningPage";
import KirimanPage from "../features/pic/pages/KirimanPage";
import ClosingPage from "../features/pic/pages/ClosingPage";
import ReportPage from "../features/pic/pages/ReportPage";

// Halaman Admin baru diunduh saat dibuka, jadi pengunjung landing page tidak ikut mengunduhnya.
const adminPage = (load) => async () => ({ Component: (await load()).default });

const router = createBrowserRouter([
  {
    path: "/",
    element: <LandingPage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/register",
    element: <RegisterPage />,
  },
  // Penjagaan login dipasang di induknya, jadi semua halaman di bawah /pic dan /admin otomatis terlindungi.
  {
    path: "/pic",
    element: (
      <ProtectedRoute allowedRoles={["pic_cabang"]}>
        <PicLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/pic/dashboard" replace /> },
      { path: "dashboard", element: <OpeningPage /> },
      { path: "kiriman", element: <KirimanPage /> },
      { path: "closing", element: <ClosingPage /> },
      { path: "report", element: <ReportPage /> },
    ],
  },
  {
    path: "/admin",
    element: (
      <ProtectedRoute allowedRoles={["admin_pusat"]}>
        <AdminShell />
      </ProtectedRoute>
    ),
    // Saat halaman Admin dibuka langsung dari alamatnya, ini tampil selama kodenya diunduh.
    hydrateFallbackElement: <AdminLoading />,
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      { path: "dashboard", lazy: adminPage(() => import("../features/admin/pages/AdminDashboardPage")) },
      { path: "reports", lazy: adminPage(() => import("../features/admin/pages/AdminReportsPage")) },
      { path: "reports/:reportId", lazy: adminPage(() => import("../features/admin/pages/AdminReportDetailPage")) },
      { path: "recap", lazy: adminPage(() => import("../features/admin/pages/AdminRecapPage")) },
      { path: "forecast", lazy: adminPage(() => import("../features/admin/pages/AdminForecastPage")) },
      { path: "menu", lazy: adminPage(() => import("../features/admin/pages/AdminMenuPage")) },
      { path: "accounts", lazy: adminPage(() => import("../features/admin/pages/AdminAccountsPage")) },
      { path: "whatsapp", lazy: adminPage(() => import("../features/admin/pages/AdminInboxPage")) },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);

export default router;
