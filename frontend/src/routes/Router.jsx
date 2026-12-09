import { createBrowserRouter, Navigate } from "react-router-dom";
import LandingPage from "../features/landing_page/pages/LandingPage";
import LoginPage from "../features/login_and_register/pages/LoginPage";
import RegisterPage from "../features/login_and_register/pages/RegisterPage";
import ProtectedRoute from "../components/ProtectedRoute";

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
    path: "/pic/laporan",
    element: (
      <ProtectedRoute allowedRoles={["pic_cabang"]}>
        <div>Dashboard Input Laporan PIC Cabang</div>
      </ProtectedRoute>
    ),
  },
  {
    path: "/admin/dashboard",
    element: (
      <ProtectedRoute allowedRoles={["admin_pusat"]}>
        <div>Dashboard Rekapitulasi 6 Cabang & AI Insight</div>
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