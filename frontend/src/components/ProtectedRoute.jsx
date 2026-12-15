import { Navigate } from "react-router-dom";
import { getSession } from "../utils/session";

export default function ProtectedRoute({ allowedRoles, children }) {
  const session = getSession();

  if (!session || !allowedRoles.includes(session.user.role)) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
