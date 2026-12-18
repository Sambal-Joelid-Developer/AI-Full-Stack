import { lazy, Suspense } from "react";
import AdminLoading from "./AdminLoading";

const AdminLayout = lazy(() => import("./AdminLayout"));

// Kerangka Admin ikut diunduh belakangan, bersama halaman-halamannya.
export default function AdminShell() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminLayout />
    </Suspense>
  );
}
