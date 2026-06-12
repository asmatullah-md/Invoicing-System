import { useContext } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useContext(AuthContext);

  // ⏳ Safety checkpoint: Hold route evaluation while checking local token buffers
  if (loading) {
    return (
      <div className="min-h-screen bg-cream-canvas flex items-center justify-center">
        <span className="text-[14px] font-medium-ledger text-driftwood animate-pulse">
          Synchronizing Ledger Session...
        </span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}