
import { useEffect, useMemo, useState } from "react";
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

function formatDate(value) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Dakar",
  }).format(new Date(value));
}

function formatTime(value) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Dakar",
  }).format(new Date(value));
}

function getPatientName(appointment) {
  const patient = appointment?.patient;
  if (!patient) return "Unknown patient";

  return `${patient.firstName || ""} ${patient.lastName || ""}`.trim();
}

function canComplete(appointment) {
  return (
    appointment?.status === "CONFIRMED" &&
    new Date(appointment.endAt).getTime() <= Date.now()
  );
}

const EMPTY_REPORT = {
  summary: "",
  findings: "",
  treatment: "",
  instructions: "",
  followUp: "",
};

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const [showReportForm, setShowReportForm] = useState(false);
  const [report, setReport] = useState(EMPTY_REPORT);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadAppointments() {
    try {
      setError("");
      const data = await apiRequest("/doctors/me/appointments");
      setAppointments(getAppointments(data));
    } catch (err) {
      setError(err.message || "Unable to load appointments.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, []);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const matchesStatus =
        activeFilter === "ALL" || appointment.status === activeFilter;

      const patientName = getPatientName(appointment).toLowerCase();
      const query = search.toLowerCase();

      const matchesSearch =
        patientName.includes(query) ||
        formatDate(appointment.startAt).toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [appointments, activeFilter, search]);

  async function openDetails(appointmentId) {
    try {
      setDetailsLoading(true);
      setSelectedAppointment(null);
      setShowReportForm(false);
      setReport(EMPTY_REPORT);

      const data = await apiRequest(
        `/doctors/me/appointments/${appointmentId}`
      );

      setSelectedAppointment(
        data.appointment || data.data?.appointment || data.data || data
      );
    } catch (err) {
      setError(err.message || "Unable to load appointment details.");
    } finally {
      setDetailsLoading(false);
    }
  }

  async function updateStatus(appointmentId, status) {
    const action = `${appointmentId}-${status}`;

    try {
      setActionLoading(action);
      setError("");
      setSuccess("");

      await apiRequest(`/doctors/me/appointments/${appointmentId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      setSuccess(
        status === "CONFIRMED"
          ? "Appointment confirmed successfully."
          : "Appointment rejected successfully."
      );

      await loadAppointments();

      if (selectedAppointment?.id === appointmentId) {
        await openDetails(appointmentId);
      }
    } catch (err) {
      setError(err.message || "Unable to update appointment.");
    } finally {
      setActionLoading(null);
    }
  }

  function updateReport(field, value) {
    setReport((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function submitReport() {
    if (
      !report.summary.trim() ||
      !report.treatment.trim() ||
      !report.instructions.trim()
    ) {
      setError("Please complete the summary, treatment, and instructions.");
      return;
    }

    const appointmentId = selectedAppointment.id;

    try {
      setActionLoading(`${appointmentId}-REPORT`);
      setError("");
      setSuccess("");

      await apiRequest(
        `/doctors/me/appointments/${appointmentId}/report`,
        {
          method: "POST",
          body: JSON.stringify({
            summary: report.summary.trim(),
            findings: report.findings.trim(),
            treatment: report.treatment.trim(),
            instructions: report.instructions.trim(),
            followUp: report.followUp.trim(),
          }),
        }
      );

      setSuccess("Consultation report saved. Appointment completed!");
      setShowReportForm(false);
      setReport(EMPTY_REPORT);

      await loadAppointments();
      await openDetails(appointmentId);
    } catch (err) {
      setError(err.message || "Unable to submit consultation report.");
    } finally {
      setActionLoading(null);
    }
  }

  const counts = FILTERS.reduce((result, filter) => {
    result[filter] =
      filter === "ALL"
        ? appointments.length
        : appointments.filter((item) => item.status === filter).length;

    return result;
  }, {});

  if (loading) {
    return <div className="page-loading">Loading appointments...</div>;
  }

  return (
    <div className="appointments-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR PRACTICE</p>
          <h1>Appointments</h1>
          <p className="page-subtitle">
            Manage your appointments and keep track of your patients.
          </p>
        </div>

        <div className="appointment-total">
          <strong>{appointments.length}</strong>
          <span>Total appointments</span>
        </div>
      </div>

      {error && <div className="appointment-alert error">{error}</div>}
      {success && <div className="appointment-alert success">{success}</div>}

      <div className="appointment-toolbar">
        <div className="appointment-filters">
          {FILTERS.map((filter) => (
            <button
              key={filter}
              className={`filter-button ${
                activeFilter === filter ? "active" : ""
              }`}
              onClick={() => setActiveFilter(filter)}
            >
              {filter === "ALL" ? "All" : STATUS_LABELS[filter]}
              <span>{counts[filter]}</span>
            </button>
          ))}
        </div>

        <input
          className="appointment-search"
          type="search"
          placeholder="Search patient or date..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="appointments-card">
        {filteredAppointments.length === 0 ? (
          <div className="empty-appointments">
            <div className="empty-icon">▤</div>
            <h3>No appointments found</h3>
            <p>
              {search || activeFilter !== "ALL"
                ? "Try changing your search or filter."
                : "Your appointments will appear here."}
            </p>
          </div>
        ) : (
          <div className="appointments-list">
            {filteredAppointments.map((appointment) => (
              <div className="appointment-row" key={appointment.id}>
                <div className="appointment-date">
                  <strong>{formatTime(appointment.startAt)}</strong>
                  <span>{formatDate(appointment.startAt)}</span>
                </div>

                <div className="appointment-patient">
                  <div className="patient-avatar">
                    {getPatientName(appointment).charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <strong>{getPatientName(appointment)}</strong>
                    <span>{appointment.reason || "No reason provided"}</span>
                  </div>
                </div>

                <span
                  className={`status-badge ${appointment.status?.toLowerCase()}`}
                >
                  {STATUS_LABELS[appointment.status] || appointment.status}
                </span>

                <div className="appointment-actions">
                  {appointment.status === "PENDING" && (
                    <>
                      <button
                        className="action-button confirm"
                        disabled={actionLoading !== null}
                        onClick={() =>
                          updateStatus(appointment.id, "CONFIRMED")
                        }
                      >
                        {actionLoading === `${appointment.id}-CONFIRMED`
                          ? "..."
                          : "Confirm"}
                      </button>

                      <button
                        className="action-button reject"
                        disabled={actionLoading !== null}
                        onClick={() =>
                          updateStatus(appointment.id, "REJECTED")
                        }
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {canComplete(appointment) && (
                    <button
                      className="action-button confirm"
                      onClick={() => openDetails(appointment.id)}
                    >
                      Complete
                    </button>
                  )}

                  <button
                    className="action-button details"
                    onClick={() => openDetails(appointment.id)}
                  >
                    View details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {(detailsLoading || selectedAppointment) && (
        <div
          className="appointment-modal-backdrop"
          onClick={() => {
            if (!detailsLoading && actionLoading === null) {
              setSelectedAppointment(null);
              setShowReportForm(false);
            }
          }}
        >
          <div
            className="appointment-modal"
            onClick={(event) => event.stopPropagation()}
          >
            {detailsLoading ? (
              <div className="modal-loading">Loading details...</div>
            ) : (
              <>
                <div className="modal-header">
                  <div>
                    <p className="eyebrow">APPOINTMENT DETAILS</p>
                    <h2>{getPatientName(selectedAppointment)}</h2>
                  </div>

                  <button
                    className="modal-close"
                    disabled={actionLoading !== null}
                    onClick={() => {
                      setSelectedAppointment(null);
                      setShowReportForm(false);
                    }}
                  >
                    ×
                  </button>
                </div>

                <div className="modal-info-grid">
                  <div>
                    <span>Date</span>
                    <strong>
                      {formatDate(selectedAppointment.startAt)}
                    </strong>
                  </div>

                  <div>
                    <span>Time</span>
                    <strong>
                      {formatTime(selectedAppointment.startAt)} –{" "}
                      {formatTime(selectedAppointment.endAt)}
                    </strong>
                  </div>

                  <div>
                    <span>Status</span>
                    <strong>
                      {STATUS_LABELS[selectedAppointment.status] ||
                        selectedAppointment.status}
                    </strong>
                  </div>

                  <div>
                    <span>Patient email</span>
                    <strong>
                      {selectedAppointment.patient?.email || "Not available"}
                    </strong>
                  </div>
                </div>

                <div className="modal-section">
                  <h3>Appointment reason</h3>
                  <p>
                    {selectedAppointment.reason || "No reason provided."}
                  </p>
                </div>

                {selectedAppointment.consultationReport && (
                  <div className="modal-section report-section">
                    <h3>Consultation report</h3>

                    <div className="report-field">
                      <span>Summary</span>
                      <p>
                        {selectedAppointment.consultationReport.summary}
                      </p>
                    </div>

                    {selectedAppointment.consultationReport.findings && (
                      <div className="report-field">
                        <span>Findings</span>
                        <p>
                          {selectedAppointment.consultationReport.findings}
                        </p>
                      </div>
                    )}

                    <div className="report-field">
                      <span>Treatment</span>
                      <p>
                        {selectedAppointment.consultationReport.treatment}
                      </p>
                    </div>

                    <div className="report-field">
                      <span>Instructions</span>
                      <p>
                        {selectedAppointment.consultationReport.instructions}
                      </p>
                    </div>

                    {selectedAppointment.consultationReport.followUp && (
                      <div className="report-field">
                        <span>Follow-up</span>
                        <p>
                          {selectedAppointment.consultationReport.followUp}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {selectedAppointment.status === "PENDING" && (
                  <div className="modal-actions">
                    <button
                      className="action-button confirm"
                      disabled={actionLoading !== null}
                      onClick={() =>
                        updateStatus(selectedAppointment.id, "CONFIRMED")
                      }
                    >
                      Confirm appointment
                    </button>

                    <button
                      className="action-button reject"
                      disabled={actionLoading !== null}
                      onClick={() =>
                        updateStatus(selectedAppointment.id, "REJECTED")
                      }
                    >
                      Reject appointment
                    </button>
                  </div>
                )}

                {selectedAppointment.status === "CONFIRMED" &&
                  !canComplete(selectedAppointment) && (
                    <div className="appointment-alert">
                      This appointment can be completed after its scheduled
                      end time.
                    </div>
                  )}

                {canComplete(selectedAppointment) &&
                  !selectedAppointment.consultationReport &&
                  !showReportForm && (
                    <div className="modal-actions">
                      <button
                        className="action-button confirm"
                        onClick={() => {
                          setError("");
                          setShowReportForm(true);
                        }}
                      >
                        Complete appointment
                      </button>
                    </div>
                  )}

                {showReportForm && (
                  <div className="modal-section report-form-section">
                    <h3>Consultation report</h3>
                    <p>
                      Complete this report before marking the appointment as
                      finished.
                    </p>

                    <div className="report-form">
                      <label>
                        Summary <span>*</span>
                        <textarea
                          rows="3"
                          placeholder="Describe the consultation..."
                          value={report.summary}
                          onChange={(event) =>
                            updateReport("summary", event.target.value)
                          }
                        />
                      </label>

                      <label>
                        Findings
                        <textarea
                          rows="3"
                          placeholder="Record your clinical findings..."
                          value={report.findings}
                          onChange={(event) =>
                            updateReport("findings", event.target.value)
                          }
                        />
                      </label>

                      <label>
                        Treatment <span>*</span>
                        <textarea
                          rows="3"
                          placeholder="Describe the treatment provided..."
                          value={report.treatment}
                          onChange={(event) =>
                            updateReport("treatment", event.target.value)
                          }
                        />
                      </label>

                      <label>
                        Instructions <span>*</span>
                        <textarea
                          rows="3"
                          placeholder="Instructions for the patient..."
                          value={report.instructions}
                          onChange={(event) =>
                            updateReport("instructions", event.target.value)
                          }
                        />
                      </label>

                      <label>
                        Follow-up
                        <textarea
                          rows="2"
                          placeholder="Optional follow-up recommendations..."
                          value={report.followUp}
                          onChange={(event) =>
                            updateReport("followUp", event.target.value)
                          }
                        />
                      </label>

                      <div className="modal-actions">
                        <button
                          className="action-button details"
                          disabled={actionLoading !== null}
                          onClick={() => {
                            setShowReportForm(false);
                            setReport(EMPTY_REPORT);
                            setError("");
                          }}
                        >
                          Cancel
                        </button>

                        <button
                          className="action-button confirm"
                          disabled={actionLoading !== null}
                          onClick={submitReport}
                        >
                          {actionLoading ===
                          `${selectedAppointment.id}-REPORT`
                            ? "Saving report..."
                            : "Save report and complete"}
                        </button>
                      </div>
                    </div>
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
