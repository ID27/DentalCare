
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  ClipboardList,
  RefreshCw,
  Stethoscope,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";

const FILTERS = [
  "ALL",
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
];

const STATUS_LABELS = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

function getAppointments(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.appointments)) return data.appointments;
  if (Array.isArray(data?.data?.appointments)) return data.data.appointments;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getAppointment(data) {
  return (
    data?.appointment ||
    data?.data?.appointment ||
    data?.data ||
    data
  );
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Dakar",
  }).format(date);
}

function formatTime(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Dakar",
  }).format(date);
}

function getDoctor(appointment) {
  const doctor = appointment?.doctor;
  const user = doctor?.user || doctor?.profile?.user;

  return {
    name:
      user?.firstName || user?.lastName
        ? `Dr. ${user.firstName || ""} ${user.lastName || ""}`.trim()
        : doctor?.firstName || doctor?.lastName
          ? `Dr. ${doctor.firstName || ""} ${doctor.lastName || ""}`.trim()
          : "Your dentist",
    specialty: doctor?.specialty || doctor?.profile?.specialty || "",
    clinic:
      doctor?.clinicName ||
      doctor?.profile?.clinicName ||
      "",
  };
}

function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  async function loadAppointments(isRefresh = false) {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const data = await apiRequest("/patients/me/appointments");
      setAppointments(getAppointments(data));
    } catch (err) {
      setError(err.message || "Unable to load your appointments.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, []);

  async function openDetails(appointmentId) {
    setSelectedAppointment(null);
    setDetailsLoading(true);
    setError("");

    try {
      const data = await apiRequest(
        `/patients/me/appointments/${appointmentId}`
      );

      setSelectedAppointment(getAppointment(data));
    } catch (err) {
      setError(err.message || "Unable to load appointment details.");
    } finally {
      setDetailsLoading(false);
    }
  }

  const filteredAppointments = useMemo(() => {
    return appointments
      .filter(
        (appointment) =>
          activeFilter === "ALL" ||
          appointment.status === activeFilter
      )
      .sort(
        (a, b) =>
          new Date(b.startAt).getTime() -
          new Date(a.startAt).getTime()
      );
  }, [appointments, activeFilter]);

  const counts = FILTERS.reduce((result, filter) => {
    result[filter] =
      filter === "ALL"
        ? appointments.length
        : appointments.filter(
            (appointment) => appointment.status === filter
          ).length;

    return result;
  }, {});

  if (loading) {
    return (
      <div className="patient-appointments-loading">
        <div className="loading-spinner" />
        <p>Loading your appointments...</p>
      </div>
    );
  }

  return (
    <div className="patient-appointments-page">
      <header className="patient-appointments-header">
        <Link to="/dashboard" className="patient-back-link">
          <ArrowLeft size={18} />
          Dashboard
        </Link>

        <div className="patient-appointments-brand">
          <div className="brand-icon">
            <Stethoscope size={21} />
          </div>
          <span>DentalCare</span>
        </div>

        <button
          className="patient-refresh-button"
          onClick={() => loadAppointments(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "refresh-spinning" : ""}
          />
          Refresh
        </button>
      </header>

      <main className="patient-appointments-main">
        <div className="patient-appointments-heading">
          <div>
            <span className="dashboard-eyebrow">
              YOUR DENTAL CARE
            </span>
            <h1>My appointments</h1>
            <p>
              View your appointment history and consultation reports.
            </p>
          </div>

          <Link to="/doctors" className="patient-book-button">
            Find a dentist
          </Link>
        </div>

        {error && (
          <div className="dashboard-error">
            <span>{error}</span>
            <button onClick={() => loadAppointments(true)}>
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        )}

        <div className="patient-appointment-filters">
          {FILTERS.map((filter) => (
            <button
              key={filter}
              className={
                activeFilter === filter ? "active" : ""
              }
              onClick={() => setActiveFilter(filter)}
            >
              {filter === "ALL" ? "All" : STATUS_LABELS[filter]}
              <span>{counts[filter]}</span>
            </button>
          ))}
        </div>

        <section className="patient-appointments-card">
          {filteredAppointments.length === 0 ? (
            <div className="patient-appointments-empty">
              <CalendarDays size={34} />
              <h3>No appointments found</h3>
              <p>
                {activeFilter === "ALL"
                  ? "Your booked appointments will appear here."
                  : "There are no appointments with this status."}
              </p>
              <Link to="/doctors" className="patient-book-button">
                Find a dentist
              </Link>
            </div>
          ) : (
            <div className="patient-appointments-list">
              {filteredAppointments.map((appointment) => {
                const doctor = getDoctor(appointment);

                return (
                  <article
                    className="patient-appointment-row"
                    key={appointment.id}
                  >
                    <div className="patient-appointment-date-icon">
                      <CalendarDays size={22} />
                    </div>

                    <div className="patient-appointment-information">
                      <strong>{doctor.name}</strong>
                      <span>{doctor.specialty || "Dental care"}</span>

                      <div className="patient-appointment-meta">
                        <span>
                          <CalendarDays size={14} />
                          {formatDate(appointment.startAt)}
                        </span>
                        <span>
                          <Clock3 size={14} />
                          {formatTime(appointment.startAt)}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`appointment-status status-${appointment.status?.toLowerCase()}`}
                    >
                      {STATUS_LABELS[appointment.status] ||
                        appointment.status}
                    </span>

                    <button
                      className="patient-view-details-button"
                      onClick={() => openDetails(appointment.id)}
                    >
                      View details
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="dashboard-footer">
          DentalCare · Your smile matters.
        </footer>
      </main>

      {(detailsLoading || selectedAppointment) && (
        <div
          className="appointment-modal-backdrop"
          onClick={() => {
            if (!detailsLoading) setSelectedAppointment(null);
          }}
        >
          <div
            className="appointment-modal patient-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            {detailsLoading ? (
              <div className="modal-loading">
                Loading appointment details...
              </div>
            ) : (
              <>
                {(() => {
                  const doctor = getDoctor(selectedAppointment);
                  const appointment =
                    selectedAppointment;

                  return (
                    <>
                      <div className="modal-header">
                        <div>
                          <p className="eyebrow">
                            APPOINTMENT DETAILS
                          </p>
                          <h2>{doctor.name}</h2>
                          {doctor.specialty && (
                            <p>{doctor.specialty}</p>
                          )}
                        </div>

                        <button
                          className="modal-close"
                          onClick={() =>
                            setSelectedAppointment(null)
                          }
                        >
                          <X size={20} />
                        </button>
                      </div>

                      <div className="modal-info-grid">
                        <div>
                          <span>Date</span>
                          <strong>
                            {formatDate(appointment.startAt)}
                          </strong>
                        </div>

                        <div>
                          <span>Time</span>
                          <strong>
                            {formatTime(appointment.startAt)} –{" "}
                            {formatTime(appointment.endAt)}
                          </strong>
                        </div>

                        <div>
                          <span>Status</span>
                          <strong>
                            {STATUS_LABELS[appointment.status] ||
                              appointment.status}
                          </strong>
                        </div>

                        <div>
                          <span>Clinic</span>
                          <strong>
                            {doctor.clinic || "Not provided"}
                          </strong>
                        </div>
                      </div>

                      <div className="modal-section">
                        <h3>Appointment reason</h3>
                        <p>
                          {appointment.reason ||
                            "No reason provided."}
                        </p>
                      </div>

                      {appointment.consultationReport ? (
                        <div className="modal-section report-section">
                          <div className="patient-report-heading">
                            <ClipboardList size={21} />
                            <div>
                              <h3>Consultation report</h3>
                              <p>
                                Your dentist's report for this visit.
                              </p>
                            </div>
                          </div>

                          <div className="report-field">
                            <span>Summary</span>
                            <p>
                              {appointment.consultationReport.summary}
                            </p>
                          </div>

                          {appointment.consultationReport.findings && (
                            <div className="report-field">
                              <span>Findings</span>
                              <p>
                                {appointment.consultationReport.findings}
                              </p>
                            </div>
                          )}

                          <div className="report-field">
                            <span>Treatment</span>
                            <p>
                              {appointment.consultationReport.treatment}
                            </p>
                          </div>

                          <div className="report-field">
                            <span>Instructions</span>
                            <p>
                              {appointment.consultationReport.instructions}
                            </p>
                          </div>

                          {appointment.consultationReport.followUp && (
                            <div className="report-field">
                              <span>Follow-up</span>
                              <p>
                                {appointment.consultationReport.followUp}
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="patient-report-unavailable">
                          <ClipboardList size={22} />
                          <div>
                            <strong>
                              {appointment.status === "COMPLETED"
                                ? "Report unavailable"
                                : "No consultation report yet"}
                            </strong>
                            <p>
                              {appointment.status === "COMPLETED"
                                ? "The appointment is marked completed, but no report was returned."
                                : "The consultation report will appear here after your dentist completes the appointment."}
                            </p>
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Appointments;
