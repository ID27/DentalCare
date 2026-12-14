
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Stethoscope, MapPin, ArrowRight, RefreshCw } from "lucide-react";
import { apiRequest } from "../services/api";

function extractArray(data, keys = []) {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data?.[key])) return data.data[key];
  }

  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function doctorUser(doctor) {
  return doctor?.user || doctor?.profile?.user || doctor;
}

function doctorName(doctor) {
  const user = doctorUser(doctor);
  return [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Doctor";
}

function formatPrice(price) {
  if (price === null || price === undefined || price === "") {
    return "Price not specified";
  }

  return `${Number(price).toLocaleString("en-US")} FCFA`;
}

export default function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDoctors();
  }, []);

  async function loadDoctors() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/patients/me/doctors");
      setDoctors(extractArray(data, ["doctors"]));
    } catch (err) {
      setError(err.message || "Could not load doctors.");
    } finally {
      setLoading(false);
    }
  }

  const specialties = useMemo(() => {
    return [...new Set(
      doctors.map((doctor) => doctor.specialty).filter(Boolean)
    )].sort();
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    const query = search.toLowerCase().trim();

    return doctors.filter((doctor) => {
      const name = doctorName(doctor).toLowerCase();
      const clinic = (doctor.clinicName || "").toLowerCase();
      const doctorSpecialty = (doctor.specialty || "").toLowerCase();

      const matchesSearch =
        !query ||
        name.includes(query) ||
        clinic.includes(query) ||
        doctorSpecialty.includes(query);

      const matchesSpecialty =
        specialty === "all" || doctor.specialty === specialty;

      return matchesSearch && matchesSpecialty;
    });
  }, [doctors, search, specialty]);

  return (
    <main className="patient-page">
      <div className="patient-page-heading">
        <div>
          <span className="eyebrow">FIND YOUR DENTIST</span>
          <h1>Meet our doctors</h1>
          <p>Find the right dental professional and book your next visit.</p>
        </div>
        <div className="doctors-heading-icon">
          <Stethoscope size={28} />
        </div>
      </div>

      <section className="doctor-search-panel">
        <div className="doctor-search-input">
          <Search size={19} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by doctor, clinic or specialty..."
          />
        </div>

        <select
          value={specialty}
          onChange={(event) => setSpecialty(event.target.value)}
          aria-label="Filter by specialty"
        >
          <option value="all">All specialties</option>
          {specialties.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </section>

      {loading && (
        <div className="patient-state">
          <div className="loading-spinner" />
          <p>Finding doctors for you...</p>
        </div>
      )}

      {!loading && error && (
        <div className="patient-error">
          <p>{error}</p>
          <button className="secondary-button" onClick={loadDoctors}>
            <RefreshCw size={16} /> Try again
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="doctor-results-heading">
            <p>
              <strong>{filteredDoctors.length}</strong>{" "}
              {filteredDoctors.length === 1 ? "doctor" : "doctors"} found
            </p>
          </div>

          {filteredDoctors.length === 0 ? (
            <div className="patient-empty">
              <Stethoscope size={30} />
              <h3>No doctors found</h3>
              <p>Try another name or specialty.</p>
              <button
                className="text-button"
                onClick={() => {
                  setSearch("");
                  setSpecialty("all");
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="doctors-grid">
              {filteredDoctors.map((doctor) => {
                const user = doctorUser(doctor);
                const id = doctor.id || doctor.doctorId;

                return (
                  <article className="doctor-card" key={id}>
                    <div className="doctor-card-top">
                      <div className="doctor-avatar">
                        {user?.firstName?.[0] || "D"}
                        {user?.lastName?.[0] || ""}
                      </div>
                      <span className="doctor-specialty">
                        {doctor.specialty || "Dental professional"}
                      </span>
                    </div>

                    <h2>Dr. {doctorName(doctor)}</h2>

                    <div className="doctor-card-detail">
                      <MapPin size={16} />
                      <span>{doctor.clinicName || "Clinic not specified"}</span>
                    </div>

                    <div className="doctor-card-bottom">
                      <div>
                        <span className="muted-label">Consultation</span>
                        <strong>{formatPrice(doctor.consultationPrice)}</strong>
                      </div>

                      <Link
                        className="doctor-profile-link"
                        to={`/doctors/${id}`}
                      >
                        View profile <ArrowRight size={16} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </main>
  );
}
