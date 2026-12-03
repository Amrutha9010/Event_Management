import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children, role = "USER" }) {
  const { isAuthenticated, isAdmin } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to={role === "ADMIN" ? "/admin/login" : "/user/login"} replace />;
  }

  if (role === "USER" && isAdmin) return <Navigate to="/admin/home" replace />;
  if (role === "ADMIN" && !isAdmin) return <Navigate to="/user/login" replace />;

  return children;
}

export default ProtectedRoute;
