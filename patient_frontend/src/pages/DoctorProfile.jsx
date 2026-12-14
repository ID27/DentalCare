
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, CalendarDays, Clock, MapPin, Stethoscope,
  CheckCircle2, AlertCircle, LoaderCircle
} from "lucide-react";
import { apiRequest } from "../services/api";

const TIME_ZONE = "Africa/Dakar";

function extractObject(data, keys = []) {
  for (const key of keys) {
    if (data?.[key] && !Array.isArray(data[key])) return data[key];
    if (data?.data?.[key] && !Array.isArray(data.data[key])) {
      return data.data[key];
    }
  }
  return data?.data || data;
}

function extractArray(data, keys = []) {
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data?.[key])) return data.data[key];
  }
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getDoctorUser(doctor) {
  return doctor?.user || doctor?.profile?.user || doctor;
}

function getDoctorName(doctor) {
  const user = getDoctorUser(doctor);
  return [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Doctor";
}

function getLocalDateString(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${dateString}T12:00:00Z`));
}

function formatPrice(price) {
  if (price === null || price === undefined || price === "") {
    return "Not specified";
  }
  return `${Number(price).toLocaleString("en-US")} FCFA`;
}

function timeLabel(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function getAvailabilityRows(data) {
  return extractArray(data, ["availability", "availabilities", "slots"])
    .filter((item) => item.isActive !== false);
}

function getBlockedStarts(data) {
  const rows = extractArray(data, [
    "appointments", "bookedAppointments", "bookedSlots"
  ]);

  return rows.map((item) => {
    const value = item.startAt || item.start || item.startTime;
    if (!value) return null;
    return new Date(value).getTime();
  }).filter(Number.isFinite);
}

function generateSlots(dateString, availability, blockedStarts) {
  if (!dateString) return [];

  // Senegal uses UTC+00:00, so the selected date and time map directly to UTC.
  const day = new Date(`${dateString}T12:00:00Z`).getUTCDay();
  const now = Date.now();

  const slots = [];

  availability
    .filter((item) => Number(item.dayOfWeek) === day)
    .forEach((item) => {
      const start = Number(item.startMinute);
      const end = Number(item.endMinute);

      for (let minute = start; minute + 30 <= end; minute += 30) {
        const time = timeLabel(minute);
        const startAt = new Date(
          `${dateString}T${time}:00+00:00`
        ).toISOString();

        const timestamp = new Date(startAt).getTime();
        const isBlocked = blockedStarts.some(
          (blocked) => blocked === timestamp
        );

        if (timestamp > now && !isBlocked) {
          slots.push({ time, startAt });
        }
      }
    });

  return [...new Map(slots.map((slot) => [slot.startAt, slot])).values()]
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
}

export default function DoctorProfile() {
  const { doctorId } = useParams();

  const [doctor, setDoctor] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [blockedStarts, setBlockedStarts] = useState([]);
  const [selectedDate, setSelectedDate] = useState(getLocalDateString());
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    loadDoctor();
  }, [doctorId]);

  async function loadDoctor() {
    setLoading(true);
    setError("");

    try {
      const [doctorResponse, availabilityResponse] = await Promise.all([
        apiRequest(`/patients/me/doctors/${doctorId}`),
        apiRequest(`/patients/me/doctors/${doctorId}/availability`),
      ]);

      const doctorData = extractObject(doctorResponse, ["doctor"]);
      setDoctor(doctorData);

      // Some APIs may include appointments/booked slots with availability.
      setAvailability(getAvailabilityRows(availabilityResponse));
      setBlockedStarts(getBlockedStarts(availabilityResponse));
    } catch (err) {
      setError(err.message || "Could not load this doctor's profile.");
    } finally {
      setLoading(false);
    }
  }

  const slots = useMemo(
    () => generateSlots(selectedDate, availability, blockedStarts),
    [selectedDate, availability, blockedStarts]
  );

  function changeDate(value) {
    setSelectedDate(value);
    setSelectedSlot(null);
    setSuccess(null);
    setError("");
  }

  async function handleBooking(event) {
    event.preventDefault();

    if (!selectedSlot) {
      setError("Please select an appointment time.");
      return;
    }

    setBooking(true);
    setError("");
    setSuccess(null);

    try {
      const result = await apiRequest("/patients/me/appointments", {
        method: "POST",
        body: JSON.stringify({
          doctorId,
          startAt: selectedSlot.startAt,
          reason: reason.trim() || undefined,
        }),
      });

      setSuccess({
        appointment: result?.appointment || result?.data?.appointment || result?.data || result,
        date: selectedDate,
        time: selectedSlot.time,
      });

      setSelectedSlot(null);
      setReason("");
    } catch (err) {
      setError(
        err.message ||
        "We couldn't book this appointment. The selected time may no longer be available."
      );
    } finally {
      setBooking(false);
    }
  }

  if (loading) {
    return (
      <div className="patient-state">
        <div className="loading-spinner" />
        <p>Loading doctor profile...</p>
      </div>
    );
  }

  if (error && !doctor) {
    return (
      <main className="patient-page">
        <div className="patient-error">
          <p>{error}</p>
          <Link to="/doctors" className="text-button">Back to doctors</Link>
        </div>
      </main>
    );
  }

  if (!doctor) return null;

  const user = getDoctorUser(doctor);
  const name = getDoctorName(doctor);

  return (
    <main className="patient-page">
      <Link to="/doctors" className="back-link">
        <ArrowLeft size={17} /> Back to doctors
      </Link>

      <section className="doctor-profile-card">
        <div className="doctor-profile-main">
          <div className="doctor-profile-avatar">
            {user?.firstName?.[0] || "D"}{user?.lastName?.[0] || ""}
          </div>

          <div className="doctor-profile-info">
            <span className="eyebrow">DOCTOR PROFILE</span>
            <h1>Dr. {name}</h1>
            <p className="doctor-profile-specialty">
              <Stethoscope size={17} />
              {doctor.specialty || "Dental professional"}
            </p>
            <p className="doctor-profile-clinic">
              <MapPin size={17} />
              {doctor.clinicName || "Clinic not specified"}
            </p>
          </div>
        </div>

        <div className="doctor-profile-price">
          <span className="muted-label">Consultation price</span>
          <strong>{formatPrice(doctor.consultationPrice)}</strong>
        </div>
      </section>

      <div className="profile-content-grid">
        <section className="profile-information-card">
          <div className="section-heading">
            <div className="section-icon"><Stethoscope size={19} /></div>
            <div>
              <h2>About this doctor</h2>
              <p>Professional information</p>
            </div>
          </div>

          <div className="profile-info-row">
            <span>Specialty</span>
            <strong>{doctor.specialty || "Not specified"}</strong>
          </div>
          <div className="profile-info-row">
            <span>Clinic</span>
            <strong>{doctor.clinicName || "Not specified"}</strong>
          </div>
          <div className="profile-info-row">
            <span>Consultation price</span>
            <strong>{formatPrice(doctor.consultationPrice)}</strong>
          </div>

          <div className="profile-note">
            <CheckCircle2 size={18} />
            <p>Appointments are scheduled in 30-minute sessions.</p>
          </div>
        </section>

        <section className="booking-card" id="book-appointment">
          <div className="section-heading">
            <div className="section-icon"><CalendarDays size={19} /></div>
            <div>
              <h2>Book an appointment</h2>
              <p>Choose a date and an available time</p>
            </div>
          </div>

          {success ? (
            <div className="booking-success">
              <div className="success-icon"><CheckCircle2 size={32} /></div>
              <h3>Appointment requested!</h3>
              <p>Your appointment request has been submitted.</p>

              <div className="confirmation-details">
                <div><span>Doctor</span><strong>Dr. {name}</strong></div>
                <div><span>Date</span><strong>{formatDate(success.date)}</strong></div>
                <div><span>Time</span><strong>{success.time}</strong></div>
                <div><span>Status</span><strong className="status-pending">Pending confirmation</strong></div>
              </div>

              <Link to="/dashboard" className="primary-button">
                Go to my dashboard
              </Link>
              <button
                className="text-button"
                onClick={() => setSuccess(null)}
              >
                Book another appointment
              </button>
            </div>
          ) : (
            <form onSubmit={handleBooking} className="booking-form">
              <label className="field-label" htmlFor="appointment-date">
                <CalendarDays size={16} /> Select a date
              </label>
              <input
                id="appointment-date"
                type="date"
                min={getLocalDateString()}
                value={selectedDate}
                onChange={(event) => changeDate(event.target.value)}
                required
              />

              <div className="booking-time-heading">
                <label className="field-label">
                  <Clock size={16} /> Available times
                </label>
                <span>30-minute sessions</span>
              </div>

              {slots.length === 0 ? (
                <div className="no-slots">
                  <CalendarDays size={23} />
                  <strong>No available times</strong>
                  <p>There are no available slots for this date. Try another day.</p>
                </div>
              ) : (
                <div className="time-slots">
                  {slots.map((slot) => (
                    <button
                      type="button"
                      key={slot.startAt}
                      className={`time-slot ${selectedSlot?.startAt === slot.startAt ? "selected" : ""}`}
                      onClick={() => setSelectedSlot(slot)}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              )}

              <label className="field-label" htmlFor="appointment-reason">
                Reason for visit <span className="optional-label">(optional)</span>
              </label>
              <textarea
                id="appointment-reason"
                rows="3"
                maxLength="500"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Briefly describe why you would like an appointment..."
              />

              {error && (
                <div className="booking-error">
                  <AlertCircle size={17} />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="primary-button booking-submit"
                disabled={!selectedSlot || booking}
              >
                {booking ? (
                  <><LoaderCircle size={18} className="spin" /> Booking...</>
                ) : (
                  <>Confirm appointment <ArrowLeft size={17} className="button-arrow" /></>
                )}
              </button>

              <p className="booking-disclaimer">
                Your appointment will remain pending until the doctor confirms it.
              </p>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
