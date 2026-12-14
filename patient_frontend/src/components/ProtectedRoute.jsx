
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { apiRequest } from "../services/api";

function ProtectedRoute() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const data = await apiRequest("/auth/me");

        const user = data.user || data.data?.user || data.data;

        if (!user || user.role !== "PATIENT") {
          throw new Error("Patient session required");
        }

        if (active) setStatus("authenticated");
      } catch {
        if (active) setStatus("unauthenticated");
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") {
    return (
      <div className="page-loading">
        <div className="loading-spinner" />
        <p>Checking your session...</p>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
