
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import DoctorLayout from "./components/DoctorLayout";
import ProtectedRoute from "./components/ProtectedRoute";

import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Appointments from "./pages/Appointments";
import Patients from "./pages/Patients";
import Availability from "./pages/Availability";

function Placeholder({ title }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      <p className="card-subtitle">
        This section is coming soon.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public pages */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected doctor pages */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DoctorLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />

            <Route
              path="/appointments"
              element={<Appointments />} 
            />

            <Route
              path="/patients"
              element={<Patients />}
            />

            <Route
              path="/availability"
              element={<Availability />}
            />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
