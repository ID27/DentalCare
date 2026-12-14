
import { useEffect, useMemo, useState } from "react";
import {
  Stethoscope,
  CalendarDays,
  UserRound,
  LogOut,
  Clock3,
  CheckCircle2,
  ClipboardList,
  ArrowRight,
  Heart,
  RefreshCw,
  Eye,
} from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { apiRequest } from "../services/api";

function getArray(data, keys) {
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data?.[key])) return data.data[key];
  }

  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data)) return data;

  return [];
}

function getDoctorName(appointment) {
  const doctor = appointment?.doctor;
  const user = doctor?.user || doctor?.profile?.user;

  if (user?.firstName || user?.lastName) {
    return `Dr. ${user.firstName || ""} ${user.lastName || ""}`.trim();
  }

  if (doctor?.firstName || doctor?.lastName) {
    return `Dr. ${doctor.firstName || ""} ${doctor.lastName || ""}`.trim();
  }

  return "Your dentist";
}

function formatDate(dateValue) {
  if (!dateValue) return "Date unavailable";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dakar",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatTime(dateValue) {
  if (!dateValue) return "";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dakar",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getStatusLabel(status) {
  const labels = {
    PENDING: "Pending",
    CONFIRMED: "Confirmed",
    REJECTED: "Rejected",
    CANCELLED: "Cancelled",
    COMPLETED: "Completed",
  };

  return labels[status] || status || "Unknown";
}

function Dashboard() {
  const navigate = useNavigate();

  const [patient, setPatient] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  async function loadDashboard(isRefresh = false) {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const [profileResult, appointmentsResult] = await Promise.allSettled([
        apiRequest("/patients/me"),
        apiRequest("/patients/me/appointments"),
      ]);

      if (profileResult.status === "fulfilled") {
        const data = profileResult.value;
        const profile =
          data.patient ||
          data.data?.patient ||
          data.data ||
          data;

        setPatient(profile);
      }

      if (appointmentsResult.status === "fulfilled") {
        setAppointments(
          getArray(appointmentsResult.value, [
            "appointments",
            "data",
          ])
        );
      } else {
        setError("We couldn't load your appointments. Please try again.");
      }

      if (
        profileResult.status === "rejected" &&
        appointmentsResult.status === "rejected"
      ) {
        setError("We couldn't load your dashboard. Please try again.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const upcomingAppointments = useMemo(() => {
    const now = new Date();

    return appointments
      .filter((appointment) => {
        const start = new Date(appointment.startAt);

        return (
          start >= now &&
          ["PENDING", "CONFIRMED"].includes(appointment.status)
        );
      })
      .sort(
        (a, b) =>
          new Date(a.startAt).getTime() -
          new Date(b.startAt).getTime()
      );
  }, [appointments]);

  const recentAppointments = useMemo(() => {
    return [...appointments]
      .sort(
        (a, b) =>
          new Date(b.startAt).getTime() -
          new Date(a.startAt).getTime()
      )
      .slice(0, 5);
  }, [appointments]);

  const stats = {
    total: appointments.length,
    upcoming: upcomingAppointments.length,
    completed: appointments.filter(
      (appointment) => appointment.status === "COMPLETED"
    ).length,
    pending: appointments.filter(
      (appointment) => appointment.status === "PENDING"
    ).length,
  };

  async function handleLogout() {
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
      });

      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message || "Could not log out.");
    }
  }

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner" />
        <p>Preparing your dashboard...</p>
      </div>
    );
  }

  const firstName = patient?.firstName || "there";

  return (
    <div className="patient-dashboard">
      <header className="dashboard-header">
        <div className="dashboard-brand">
          <div className="brand-icon">
            <Stethoscope size={22} />
          </div>
          <span>DentalCare</span>
        </div>

        <div className="dashboard-header-actions">
          <div className="patient-header-user">
            <div className="patient-avatar">
              {(patient?.firstName?.[0] || "P").toUpperCase()}
            </div>
            <span>{patient?.firstName || "Patient"}</span>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="dashboard-welcome">
          <div>
            <span className="dashboard-eyebrow">
              YOUR PERSONAL DENTAL SPACE
            </span>

            <h1>Hello, {firstName}!</h1>

            <p>
              Keep your dental care organized. Check your appointments
              and stay connected with your dentist.
            </p>
          </div>

          <div className="welcome-icon">
            <Heart size={35} />
          </div>
        </section>

        {error && (
          <div className="dashboard-error">
            <span>{error}</span>
            <button
              onClick={() => loadDashboard(true)}
              disabled={refreshing}
            >
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        )}

        <section className="dashboard-stats">
          <div className="patient-stat-card">
            <div className="patient-stat-icon green">
              <ClipboardList size={21} />
            </div>
            <div>
              <span>Total appointments</span>
              <strong>{stats.total}</strong>
            </div>
          </div>

          <div className="patient-stat-card">
            <div className="patient-stat-icon blue">
              <CalendarDays size={21} />
            </div>
            <div>
              <span>Upcoming</span>
              <strong>{stats.upcoming}</strong>
            </div>
          </div>

          <div className="patient-stat-card">
            <div className="patient-stat-icon purple">
              <CheckCircle2 size={21} />
            </div>
            <div>
              <span>Completed</span>
              <strong>{stats.completed}</strong>
            </div>
          </div>

          <div className="patient-stat-card">
            <div className="patient-stat-icon orange">
              <Clock3 size={21} />
            </div>
            <div>
              <span>Pending</span>
              <strong>{stats.pending}</strong>
            </div>
          </div>
        </section>

        <div className="dashboard-content-grid">
          <section className="patient-content-card upcoming-card">
            <div className="patient-section-heading">
              <div>
                <h2>Upcoming appointments</h2>
                <p>Your next scheduled dental visits.</p>
              </div>

              <CalendarDays size={21} />
            </div>

            {upcomingAppointments.length === 0 ? (
              <div className="patient-empty-state">
                <div className="empty-icon">
                  <CalendarDays size={25} />
                </div>
                <h3>No upcoming appointments</h3>
                <p>
                  When you book a dental appointment, it will appear here.
                </p>
              </div>
            ) : (
              <div className="upcoming-list">
                {upcomingAppointments.slice(0, 4).map((appointment) => (
                  <div className="upcoming-item" key={appointment.id}>
                    <div className="appointment-date-icon">
                      <CalendarDays size={20} />
                    </div>

                    <div className="appointment-main-info">
                      <strong>{getDoctorName(appointment)}</strong>
                      <span>{formatDate(appointment.startAt)}</span>
                      <span>{formatTime(appointment.startAt)}</span>
                    </div>

                    <span
                      className={`appointment-status status-${appointment.status?.toLowerCase()}`}
                    >
                      {getStatusLabel(appointment.status)}
                    </span>

                    <Link
                      to="/appointments"
                      className="appointment-view-link"
                      title="View appointment details"
                    >
                      <Eye size={17} />
                    </Link>
                  </div>
                ))}
              </div>
            )}

            <Link to="/appointments" className="dashboard-card-link">
              View all appointments
              <ArrowRight size={16} />
            </Link>
          </section>

          <section className="patient-content-card account-card">
            <div className="patient-section-heading">
              <div>
                <h2>Your profile</h2>
                <p>Your registered information.</p>
              </div>
              <UserRound size={21} />
            </div>

            <div className="patient-profile-avatar">
              {(patient?.firstName?.[0] || "P").toUpperCase()}
              {(patient?.lastName?.[0] || "").toUpperCase()}
            </div>

            <h3>
              {patient?.firstName || "Patient"} {patient?.lastName || ""}
            </h3>

            <p className="patient-profile-email">
              {patient?.email || "Email unavailable"}
            </p>

            <div className="patient-profile-detail">
              <span>Phone number</span>
              <strong>{patient?.phone || "Not provided"}</strong>
            </div>

            <div className="patient-profile-detail">
              <span>Account type</span>
              <strong>Patient</strong>
            </div>
          </section>
        </div>

        <section className="patient-content-card recent-card">
          <div className="patient-section-heading">
            <div>
              <h2>Recent appointments</h2>
              <p>Your latest appointment activity.</p>
            </div>

            <Link to="/appointments" className="view-all-appointments">
              View all
              <ArrowRight size={16} />
            </Link>
          </div>

          {recentAppointments.length === 0 ? (
            <div className="patient-empty-state compact">
              <p>You don't have any appointment history yet.</p>
            </div>
          ) : (
            <div className="recent-table-wrapper">
              <table className="recent-table">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Status</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>
                  {recentAppointments.map((appointment) => (
                    <tr key={appointment.id}>
                      <td>{getDoctorName(appointment)}</td>
                      <td>{formatDate(appointment.startAt)}</td>
                      <td>{formatTime(appointment.startAt)}</td>
                      <td>
                        <span
                          className={`appointment-status status-${appointment.status?.toLowerCase()}`}
                        >
                          {getStatusLabel(appointment.status)}
                        </span>
                      </td>
                      <td>
                        <Link
                          to="/appointments"
                          className="appointment-view-link"
                          title="View appointment details"
                        >
                          <Eye size={17} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <Link to="/doctors" className="find-doctor-banner">
          <div className="find-doctor-icon">
            <Stethoscope size={23} />
          </div>
          <div>
            <strong>Find your dentist</strong>
            <span>
              Explore doctors and book your next appointment.
            </span>
          </div>
          <ArrowRight size={20} />
        </Link>

        <footer className="dashboard-footer">
          DentalCare · Your smile matters.
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;
