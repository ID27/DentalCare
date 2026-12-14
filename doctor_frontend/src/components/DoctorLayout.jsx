
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";

export default function DoctorLayout() {
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink to="/dashboard" className="brand">
          <span className="brand-icon">+</span>
          <span>DentalCare</span>
        </NavLink>

        <nav className="nav-links">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            Dashboard
          </NavLink>

          <NavLink
            to="/appointments"
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            Appointments
          </NavLink>

          <NavLink
            to="/patients"
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            Patients
          </NavLink>

          <NavLink
            to="/availability"
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            Schedule
          </NavLink>
        </nav>

        <div className="topbar-actions">
          <button
            className="icon-button logout-button"
            type="button"
            onClick={handleLogout}
            title="Log out"
          >
            ↪
          </button>

          <div className="avatar">D</div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
