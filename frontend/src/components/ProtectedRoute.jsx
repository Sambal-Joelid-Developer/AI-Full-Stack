import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ allowedRoles, children }) {
  const token = localStorage.getItem("sj_token");
  const userRaw = localStorage.getItem("sj_user");

  // 1. Reject unauthenticated users (no token or user session stored)
  if (!token || !userRaw) {
    return <Navigate to="/login" replace />;
  }

  try {
    const user = JSON.parse(userRaw);

    // 2. Reject users whose role does not match the route's allowedRoles
    if (!user?.role || !allowedRoles.includes(user.role)) {
      return <Navigate to="/login" replace />;
    }

    // 3. Render the protected dashboard/page if authorized
    return children;
  } catch {
    // Clear corrupted localStorage data and redirect to login
    localStorage.removeItem("sj_token");
    localStorage.removeItem("sj_user");
    return <Navigate to="/login" replace />;
  }
}