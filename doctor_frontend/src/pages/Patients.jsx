
import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../services/api";

function getPatients(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.patients)) return data.patients;
  if (Array.isArray(data?.data?.patients)) return data.data.patients;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getFullName(patient) {
  return `${patient.firstName || ""} ${patient.lastName || ""}`.trim();
}

function formatDate(value) {
  if (!value) return "Not available";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Dakar",
  }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) return "Not available";

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Dakar",
  }).format(new Date(value));
}

const STATUS_LABELS = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadPatients() {
    try {
      setError("");
      const data = await apiRequest("/doctors/me/patients");
      setPatients(getPatients(data));
    } catch (err) {
      setError(err.message || "Unable to load patients.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPatients();
  }, []);

  const filteredPatients = useMemo(() => {
    const term = search.toLowerCase();

    return patients.filter((patient) => {
      const name = getFullName(patient).toLowerCase();
      const email = (patient.email || "").toLowerCase();
      const phone = (patient.phone || "").toLowerCase();

      return (
        name.includes(term) ||
        email.includes(term) ||
        phone.includes(term)
      );
    });
  }, [patients, search]);

  async function openPatient(patientId) {
    try {
      setDetailsLoading(true);
      setSelectedPatient(null);
      setError("");

      const data = await apiRequest(`/doctors/me/patients/${patientId}`);

      setSelectedPatient(
        data.patient || data.data?.patient || data.data || data
      );
    } catch (err) {
      setError(err.message || "Unable to load patient details.");
    } finally {
      setDetailsLoading(false);
    }
  }

  const selectedAppointments = useMemo(() => {
    if (!selectedPatient) return [];

    return (
      selectedPatient.appointments ||
      selectedPatient.Appointment ||
      selectedPatient.appointmentHistory ||
      []
    );
  }, [selectedPatient]);

  if (loading) {
    return <div className="page-loading">Loading patients...</div>;
  }

  return (
    <div className="patients-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR PRACTICE</p>
          <h1>Patients</h1>
          <p className="page-subtitle">
            Manage your patients and access their consultation history.
          </p>
        </div>

        <div className="appointment-total">
          <strong>{patients.length}</strong>
          <span>Registered patients</span>
        </div>
      </div>

      {error && <div className="appointment-alert error">{error}</div>}

      <div className="patients-toolbar">
        <div>
          <h2>Your patients</h2>
          <p>Patients who have booked appointments with you.</p>
        </div>

        <input
          type="search"
          className="appointment-search"
          placeholder="Search name, email or phone..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="patients-grid">
        {filteredPatients.length === 0 ? (
          <div className="empty-appointments patients-empty">
            <div className="empty-icon">♙</div>
            <h3>No patients found</h3>
            <p>
              {search
                ? "Try another search."
                : "Patients who book appointments with you will appear here."}
            </p>
          </div>
        ) : (
          filteredPatients.map((patient) => {
            const name = getFullName(patient);
            const lastAppointment =
              patient.lastAppointment ||
              patient.appointments?.[0] ||
              patient.mostRecentAppointment;

            return (
              <div className="patient-card" key={patient.id}>
                <div className="patient-card-top">
                  <div className="patient-avatar large">
                    {name.charAt(0).toUpperCase() || "P"}
                  </div>

                  <span className="patient-label">PATIENT</span>
                </div>

                <h3>{name || "Unnamed patient"}</h3>

                <div className="patient-contact">
                  <p>{patient.email || "No email available"}</p>
                  <p>{patient.phone || "No phone available"}</p>
                </div>

                <div className="patient-card-divider" />

                <div className="patient-card-bottom">
                  <div>
                    <span>Last appointment</span>
                    <strong>
                      {formatDate(
                        lastAppointment?.startAt ||
                        patient.lastAppointmentAt
                      )}
                    </strong>
                  </div>

                  <button
                    className="action-button details"
                    onClick={() => openPatient(patient.id)}
                  >
                    View profile →
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {(detailsLoading || selectedPatient) && (
        <div
          className="appointment-modal-backdrop"
          onClick={() => {
            if (!detailsLoading) setSelectedPatient(null);
          }}
        >
          <div
            className="appointment-modal patient-profile-modal"
            onClick={(event) => event.stopPropagation()}
          >
            {detailsLoading ? (
              <div className="modal-loading">Loading patient profile...</div>
            ) : (
              <>
                <div className="modal-header">
                  <div>
                    <p className="eyebrow">PATIENT PROFILE</p>
                    <h2>{getFullName(selectedPatient)}</h2>
                  </div>

                  <button
                    className="modal-close"
                    onClick={() => setSelectedPatient(null)}
                  >
                    ×
                  </button>
                </div>

                <div className="patient-profile-contact">
                  <div>
                    <span>Email</span>
                    <strong>{selectedPatient.email || "Not available"}</strong>
                  </div>
                  <div>
                    <span>Phone</span>
                    <strong>{selectedPatient.phone || "Not available"}</strong>
                  </div>
                  <div>
                    <span>Patient since</span>
                    <strong>{formatDate(selectedPatient.createdAt)}</strong>
                  </div>
                </div>

                <div className="patient-history-heading">
                  <div>
                    <h3>Appointment history</h3>
                    <p>
                      {selectedAppointments.length} appointment(s) with you
                    </p>
                  </div>
                </div>

                {selectedAppointments.length === 0 ? (
                  <div className="empty-history">
                    No appointment history available.
                  </div>
                ) : (
                  <div className="patient-history-list">
                    {selectedAppointments.map((appointment) => (
                      <div
                        className="patient-history-item"
                        key={appointment.id}
                      >
                        <div className="history-date">
                          <strong>{formatDate(appointment.startAt)}</strong>
                          <span>
                            {formatDateTime(appointment.startAt)}
                          </span>
                        </div>

                        <span
                          className={`status-badge ${appointment.status?.toLowerCase()}`}
                        >
                          {STATUS_LABELS[appointment.status] ||
                            appointment.status}
                        </span>

                        {appointment.reason && (
                          <p className="history-reason">
                            {appointment.reason}
                          </p>
                        )}

                        {appointment.consultationReport && (
                          <div className="history-report">
                            <h4>Consultation report</h4>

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
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
