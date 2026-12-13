import { createBrowserRouter, Link, Navigate } from "react-router-dom";
import LandingPage from "../features/landing_page/pages/LandingPage";
import LoginPage from "../features/login_and_register/pages/LoginPage";
import RegisterPage from "../features/login_and_register/pages/RegisterPage";
import ProtectedRoute from "../components/ProtectedRoute";

//PIC Pages
import OpeningPage from "../features/pic/pages/OpeningPage";
import KirimanPage from "../features/pic/pages/KirimanPage";
import ClosingPage from "../features/pic/pages/ClosingPage";
import ReportPage from "../features/pic/pages/ReportPage";

//Admin Pages
import AdminReportsPage from "../features/admin/pages/AdminReportsPage";
import AdminForecastPage from "../features/admin/pages/AdminForecastPage";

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
  {
    path: "/pic",
    element: <Navigate to="/pic/dashboard" replace />,
  },
  {
    path: "/pic/dashboard",
    element: (
      <ProtectedRoute allowedRoles={["pic_cabang"]}>
        <OpeningPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/pic/kiriman",
    element: (
      <ProtectedRoute allowedRoles={["pic_cabang"]}>
        <KirimanPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/pic/closing",
    element: <ClosingPage />,
  },
  {
    path: "/pic/report",
    element: <ReportPage />,
  },
  {
    path: "/admin/dashboard",
    element: (
      <ProtectedRoute allowedRoles={["admin_pusat"]}>
        <main className="min-h-dvh bg-grey-nasi p-6 text-arang">
          <h1 className="font-heading text-2xl font-extrabold">Dashboard Admin Pusat</h1>
          <nav aria-label="Halaman Admin Pusat" className="mt-4 flex flex-wrap gap-4">
            <Link className="font-semibold text-green-joelid underline" to="/admin/reports">Daftar Laporan</Link>
            <Link className="font-semibold text-green-joelid underline" to="/admin/forecast">Prediksi &amp; Rekomendasi</Link>
          </nav>
        </main>
      </ProtectedRoute>
    ),
  },
  {
    path: "/admin/reports",
    element: <AdminReportsPage />,
  },
  {
    path: "/admin/forecast",
    element: (
      <ProtectedRoute allowedRoles={["admin_pusat"]}>
        <AdminForecastPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/menu",
    element: (
      <ProtectedRoute allowedRoles={["customer"]}>
        <div>Halaman Pemesanan Customer</div>
      </ProtectedRoute>
    ),
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);

export default router;
