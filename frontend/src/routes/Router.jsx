import { createBrowserRouter, Link, Navigate, Outlet } from "react-router-dom";
import LandingPage from "../features/landing_page/pages/LandingPage";
import LoginPage from "../features/login_and_register/pages/LoginPage";
import RegisterPage from "../features/login_and_register/pages/RegisterPage";
import ProtectedRoute from "../components/ProtectedRoute";

//PIC Pages
import PicLayout from "../features/pic/components/PicLayout";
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
        <Outlet />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      {
        path: "dashboard",
        element: (
          <main className="min-h-dvh bg-grey-nasi p-6 text-arang">
            <h1 className="font-heading text-2xl font-extrabold">Dashboard Admin Pusat</h1>
            <nav aria-label="Halaman Admin Pusat" className="mt-4 flex flex-wrap gap-4">
              <Link className="font-semibold text-green-joelid underline" to="/admin/reports">Daftar Laporan</Link>
              <Link className="font-semibold text-green-joelid underline" to="/admin/forecast">Prediksi &amp; Rekomendasi</Link>
            </nav>
          </main>
        ),
      },
      { path: "reports", element: <AdminReportsPage /> },
      { path: "forecast", element: <AdminForecastPage /> },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);

export default router;
