
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];


function getSlots(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.availability)) return data.availability;
  if (Array.isArray(data?.availabilities)) return data.availabilities;
  if (Array.isArray(data?.data?.availability)) return data.data.availability;
  if (Array.isArray(data?.data?.availabilities)) return data.data.availabilities;
  if (Array.isArray(data?.data)) return data.data;

  return [];
}


function toTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function toMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function formatTimeRange(slot) {
  return `${toTime(slot.startMinute)} – ${toTime(slot.endMinute)}`;
}

function emptyForm() {
  return {
    dayOfWeek: "1",
    startTime: "09:00",
    endTime: "17:00",
  };
}

export default function Availability() {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadSlots() {
    try {
      setError("");
      const data = await apiRequest("/doctors/me/availability");
      setSlots(getSlots(data));
    } catch (err) {
      setError(err.message || "Unable to load your schedule.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSlots();
  }, []);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function openCreateForm(day = 1) {
    setEditingId(null);
    setForm({
      ...emptyForm(),
      dayOfWeek: String(day),
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function openEditForm(slot) {
    setEditingId(slot.id);
    setForm({
      dayOfWeek: String(slot.dayOfWeek),
      startTime: toTime(slot.startMinute),
      endTime: toTime(slot.endMinute),
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm());
  }

  async function saveAvailability(event) {
    event.preventDefault();

    const startMinute = toMinutes(form.startTime);
    const endMinute = toMinutes(form.endTime);

    if (startMinute >= endMinute) {
      setError("The end time must be later than the start time.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        dayOfWeek: Number(form.dayOfWeek),
        startMinute,
        endMinute,
      };

      if (editingId) {
        await apiRequest(`/doctors/me/availability/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setSuccess("Availability updated successfully.");
      } else {
        await apiRequest("/doctors/me/availability", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Availability added successfully.");
      }

      closeForm();
      await loadSlots();
    } catch (err) {
      setError(err.message || "Unable to save availability.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(slot) {
    try {
      setError("");
      setSuccess("");

      await apiRequest(`/doctors/me/availability/${slot.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          isActive: !slot.isActive,
        }),
      });

      setSuccess(
        slot.isActive
          ? "Availability deactivated."
          : "Availability reactivated."
      );

      await loadSlots();
    } catch (err) {
      setError(err.message || "Unable to update availability.");
    }
  }

  const activeSlots = slots.filter((slot) => slot.isActive);
  const inactiveSlots = slots.filter((slot) => !slot.isActive);

  if (loading) {
    return <div className="page-loading">Loading your schedule...</div>;
  }

  return (
    <div className="availability-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR PRACTICE</p>
          <h1>My Schedule</h1>
          <p className="page-subtitle">
            Set the hours when patients can book appointments with you.
          </p>
        </div>

        <button
          className="schedule-add-button"
          onClick={() => openCreateForm()}
        >
          + Add availability
        </button>
      </div>

      {error && <div className="appointment-alert error">{error}</div>}
      {success && <div className="appointment-alert success">{success}</div>}

      <div className="schedule-stats">
        <div className="schedule-stat-card">
          <span>Active time slots</span>
          <strong>{activeSlots.length}</strong>
        </div>
        <div className="schedule-stat-card">
          <span>Inactive time slots</span>
          <strong>{inactiveSlots.length}</strong>
        </div>
        <div className="schedule-stat-card">
          <span>Available days</span>
          <strong>
            {new Set(activeSlots.map((slot) => slot.dayOfWeek)).size}
          </strong>
        </div>
      </div>

      <div className="schedule-section-heading">
        <div>
          <h2>Weekly availability</h2>
          <p>Your recurring weekly booking hours.</p>
        </div>
      </div>

      <div className="weekly-schedule">
        {DAYS.map((day, index) => {
          const daySlots = slots
            .filter((slot) => slot.dayOfWeek === index)
            .sort((a, b) => a.startMinute - b.startMinute);

          return (
            <div className="schedule-day" key={day}>
              <div className="schedule-day-name">
                <strong>{day}</strong>
                <span>
                  {daySlots.filter((slot) => slot.isActive).length} active
                </span>
              </div>

              <div className="schedule-day-slots">
                {daySlots.length === 0 ? (
                  <span className="no-slots">No availability set</span>
                ) : (
                  daySlots.map((slot) => (
                    <div
                      key={slot.id}
                      className={`schedule-slot ${
                        slot.isActive ? "slot-active" : "slot-inactive"
                      }`}
                    >
                      <div className="schedule-slot-info">
                        <strong>{formatTimeRange(slot)}</strong>
                        <span>
                          {slot.isActive ? "Available for booking" : "Inactive"}
                        </span>
                      </div>

                      <div className="schedule-slot-actions">
                        <button
                          className="slot-edit-button"
                          onClick={() => openEditForm(slot)}
                        >
                          Edit
                        </button>

                        <button
                          className={`slot-toggle-button ${
                            slot.isActive ? "deactivate" : "activate"
                          }`}
                          onClick={() => toggleActive(slot)}
                        >
                          {slot.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <button
                className="add-day-slot"
                onClick={() => openCreateForm(index)}
              >
                + Add hours
              </button>
            </div>
          );
        })}
      </div>

      {inactiveSlots.length > 0 && (
        <div className="inactive-notice">
          <strong>{inactiveSlots.length} inactive slot(s)</strong>
          <span>
            These hours are not available for new patient bookings. You can
            reactivate them whenever you want.
          </span>
        </div>
      )}

      {showForm && (
        <div
          className="appointment-modal-backdrop"
          onClick={closeForm}
        >
          <div
            className="appointment-modal schedule-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <p className="eyebrow">
                  {editingId ? "UPDATE HOURS" : "NEW HOURS"}
                </p>
                <h2>
                  {editingId ? "Edit availability" : "Add availability"}
                </h2>
              </div>

              <button className="modal-close" onClick={closeForm}>
                ×
              </button>
            </div>

            <form className="schedule-form" onSubmit={saveAvailability}>
              <div className="form-group">
                <label htmlFor="dayOfWeek">Day of the week</label>
                <select
                  id="dayOfWeek"
                  name="dayOfWeek"
                  value={form.dayOfWeek}
                  onChange={updateField}
                  required
                >
                  {DAYS.map((day, index) => (
                    <option key={day} value={index}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>

              <div className="schedule-time-fields">
                <div className="form-group">
                  <label htmlFor="startTime">Start time</label>
                  <input
                    id="startTime"
                    name="startTime"
                    type="time"
                    value={form.startTime}
                    onChange={updateField}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="endTime">End time</label>
                  <input
                    id="endTime"
                    name="endTime"
                    type="time"
                    value={form.endTime}
                    onChange={updateField}
                    required
                  />
                </div>
              </div>

              <p className="schedule-form-note">
                Appointments last 30 minutes. Your availability must allow
                enough time for a complete appointment.
              </p>

              <div className="schedule-form-actions">
                <button
                  type="button"
                  className="schedule-cancel-button"
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="schedule-add-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save changes"
                    : "Add availability"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
