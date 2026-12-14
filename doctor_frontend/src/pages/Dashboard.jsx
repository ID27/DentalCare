
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";

const TIME_ZONE = "Africa/Dakar";

function getList(response, possibleKeys) {
  if (Array.isArray(response)) return response;

  for (const key of possibleKeys) {
    if (Array.isArray(response?.[key])) return response[key];
    if (Array.isArray(response?.data?.[key])) return response.data[key];
  }

  if (Array.isArray(response?.data)) return response.data;

  return [];
}

function getDateKey(date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(date));
}

function getTime(date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

function getWeekDates(referenceDate) {
  const date = new Date(referenceDate);
  date.setHours(12, 0, 0, 0);

  const day = date.getDay();
  const difference = day === 0 ? -6 : 1 - day;

  date.setDate(date.getDate() + difference);

  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(date);
    current.setDate(date.getDate() + index);
    return current;
  });
}

function getPatientName(appointment) {
  const patient = appointment.patient;

  if (!patient) return "Patient";

  return `${patient.firstName || ""} ${patient.lastName || ""}`.trim() || "Patient";
}

export default function Dashboard() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [weekOffset, setWeekOffset] = useState(0);

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [appointmentsResponse, patientsResponse] =
          await Promise.all([
            apiRequest("/doctors/me/appointments"),
            apiRequest("/doctors/me/patients"),
          ]);

        setAppointments(
          getList(appointmentsResponse, ["appointments"])
        );

        setPatients(
          getList(patientsResponse, ["patients"])
        );
      } catch (err) {
        setError(err.message || "Could not load dashboard data.");
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const todayKey = getDateKey(new Date());

  const weekDates = useMemo(() => {
    const today = new Date();
    today.setDate(today.getDate() + weekOffset * 7);
    return getWeekDates(today);
  }, [weekOffset]);

  const stats = {
    total: appointments.length,
    pending: appointments.filter(
      (appointment) => appointment.status === "PENDING"
    ).length,
    patients: patients.length,
    completed: appointments.filter(
      (appointment) => appointment.status === "COMPLETED"
    ).length,
  };

  const todayAppointments = appointments
    .filter(
      (appointment) =>
        getDateKey(appointment.startAt) === todayKey &&
        ["PENDING", "CONFIRMED"].includes(appointment.status)
    )
    .sort(
      (a, b) =>
        new Date(a.startAt) - new Date(b.startAt)
    );

  const weekLabel = `${weekDates[0].toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  })} – ${weekDates[6].toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;

  return (
    <>
      <section className="page-heading">
        <div>
          <h1>Good morning, Doctor!</h1>
          <p>Here's what's happening with your practice today.</p>
        </div>

        <div className="date-label">
          {new Intl.DateTimeFormat("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: TIME_ZONE,
          }).format(new Date())}
        </div>
      </section>

      {loading ? (
        <div className="card loading-state">
          Loading your dashboard...
        </div>
      ) : error ? (
        <div className="card error-state">
          {error}
          <p>Check that your backend is running and you are logged in.</p>
        </div>
      ) : (
        <>
          <section className="stats-grid">
            <StatCard
              icon="▦"
              value={stats.total}
              label="Total appointments"
            />

            <StatCard
              icon="◷"
              value={stats.pending}
              label="Pending requests"
            />

            <StatCard
              icon="♙"
              value={stats.patients}
              label="My patients"
            />

            <StatCard
              icon="✓"
              value={stats.completed}
              label="Completed appointments"
            />
          </section>

          <section className="dashboard-grid">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2>Weekly schedule</h2>
                  <div className="card-subtitle">
                    Your appointments throughout the week
                  </div>
                </div>

                <div className="calendar-controls">
                  <button
                    onClick={() => setWeekOffset((value) => value - 1)}
                    type="button"
                  >
                    ‹
                  </button>

                  <span className="week-label">{weekLabel}</span>

                  <button
                    onClick={() => setWeekOffset((value) => value + 1)}
                    type="button"
                  >
                    ›
                  </button>

                  <button
                    className="today-button"
                    onClick={() => setWeekOffset(0)}
                    type="button"
                  >
                    Today
                  </button>
                </div>
              </div>

              <div className="calendar-grid">
                {weekDates.map((date) => {
                  const dateKey = getDateKey(date);

                  const dayAppointments = appointments
                    .filter(
                      (appointment) =>
                        getDateKey(appointment.startAt) === dateKey &&
                        !["CANCELLED", "REJECTED"].includes(
                          appointment.status
                        )
                    )
                    .sort(
                      (a, b) =>
                        new Date(a.startAt) - new Date(b.startAt)
                    );

                  return (
                    <div
                      className={`calendar-day ${
                        dateKey === todayKey ? "today" : ""
                      }`}
                      key={dateKey}
                    >
                      <div className="day-name">
                        {date.toLocaleDateString("en-GB", {
                          weekday: "short",
                        })}
                      </div>

                      <div className="day-number">
                        {date.getDate()}
                      </div>

                      {dayAppointments.length === 0 ? (
                        <div className="empty-day">No bookings</div>
                      ) : (
                        dayAppointments.map((appointment) => (
                          <div
                            className="calendar-event"
                            key={appointment.id}
                            title={`${getPatientName(appointment)} - ${appointment.status}`}
                          >
                            <div className="event-time">
                              {getTime(appointment.startAt)}
                            </div>
                            <div className="event-name">
                              {getPatientName(appointment)}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2>Today's appointments</h2>
                  <div className="card-subtitle">
                    {todayAppointments.length} upcoming or pending
                  </div>
                </div>
                <Link to="/appointments" className="today-button">
                  View all
                </Link>
              </div>

              {todayAppointments.length === 0 ? (
                <div className="empty-state">
                  No appointments scheduled for today.
                </div>
              ) : (
                <div className="appointment-list">
                  {todayAppointments.map((appointment) => (
                    <div className="appointment-row" key={appointment.id}>
                      <div className="appointment-time">
                        {getTime(appointment.startAt)}
                      </div>

                      <div className="patient-avatar">
                        {getPatientName(appointment)
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div className="appointment-info">
                        <strong>{getPatientName(appointment)}</strong>
                        <span>Dental consultation</span>
                      </div>

                      <span
                        className={`status status-${appointment.status}`}
                      >
                        {appointment.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="quick-panel">
              <h2>Your practice, at a glance.</h2>
              <p>
                Keep track of your appointments, manage your patients
                and organize your weekly availability.
              </p>
              <Link to="/availability">
                Manage availability →
              </Link>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2>Appointment overview</h2>
                  <div className="card-subtitle">
                    Current appointment statuses
                  </div>
                </div>
              </div>

              {["PENDING", "CONFIRMED", "COMPLETED", "REJECTED", "CANCELLED"].map(
                (status) => {
                  const count = appointments.filter(
                    (appointment) => appointment.status === status
                  ).length;

                  return (
                    <div
                      className="appointment-row"
                      key={status}
                    >
                      <div className="appointment-info">
                        <strong>{status}</strong>
                      </div>
                      <span className={`status status-${status}`}>
                        {count}
                      </span>
                    </div>
                  );
                }
              )}
            </div>
          </section>
        </>
      )}
    </>
  );
}

function StatCard({ icon, value, label }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
