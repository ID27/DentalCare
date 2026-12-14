
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Stethoscope,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { apiRequest } from "../services/api";

export default function Register() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    specialty: "",
    clinicName: "",
    consultationPrice: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Invalid or missing invitation link.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const {
        confirmPassword,
        ...registrationData
      } = form;

      const payload = {
        ...registrationData,
        token,
        consultationPrice:
          registrationData.consultationPrice === ""
            ? undefined
            : Number(registrationData.consultationPrice),
      };

      await apiRequest("/auth/doctor/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="doctor-register-page">
        <div className="doctor-register-invalid">
          <ShieldCheck size={35} />
          <h2>Invitation required</h2>
          <p>
            This registration page requires a valid doctor invitation link.
            Please contact DentalCare if you believe this is a mistake.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="doctor-register-page">
      <div className="doctor-register-shell">

        {/* LEFT BRAND PANEL */}
        <aside className="doctor-register-visual">
          <div className="register-brand">
            <div className="register-brand-icon">
              <Stethoscope size={22} />
            </div>
            <span>DentalCare</span>
          </div>

          <div className="register-visual-content">
            <span className="register-overline">
              <Sparkles size={14} />
              DOCTOR PORTAL
            </span>

            <h1>
              Better care starts with
              <span> the right connection.</span>
            </h1>

            <p>
              Join DentalCare and manage your appointments, patients,
              availability and consultations from one simple workspace.
            </p>

            <div className="register-benefits">
              <div>
                <CheckCircle2 size={18} />
                <span>Manage your appointments easily</span>
              </div>

              <div>
                <CheckCircle2 size={18} />
                <span>Keep your patient information organized</span>
              </div>

              <div>
                <CheckCircle2 size={18} />
                <span>Control your weekly availability</span>
              </div>
            </div>
          </div>

          <div className="register-visual-footer">
            <ShieldCheck size={17} />
            <span>A secure workspace for healthcare professionals</span>
          </div>

          <div className="register-decoration register-decoration-one" />
          <div className="register-decoration register-decoration-two" />
        </aside>

        {/* RIGHT FORM PANEL */}
        <main className="doctor-register-content">
          <div className="register-form-top">
            <span className="register-step-label">
              ACCOUNT SETUP
            </span>
            <span className="register-step-number">01 / 01</span>
          </div>

          <div className="register-form-heading">
            <h2>Create your account</h2>
            <p>
              Complete your professional information to get started.
            </p>
          </div>

          <form
            className="doctor-register-form"
            onSubmit={handleSubmit}
          >
            {/* PERSONAL INFORMATION */}
            <section className="register-form-section">
              <div className="register-section-heading">
                <span>01</span>
                <div>
                  <h3>Personal information</h3>
                  <p>Tell us a little about yourself.</p>
                </div>
              </div>

              <div className="register-input-grid">
                <div className="register-field">
                  <label htmlFor="firstName">First name *</label>
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    placeholder="Your first name"
                    value={form.firstName}
                    onChange={handleChange}
                    autoComplete="given-name"
                    required
                  />
                </div>

                <div className="register-field">
                  <label htmlFor="lastName">Last name *</label>
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    placeholder="Your last name"
                    value={form.lastName}
                    onChange={handleChange}
                    autoComplete="family-name"
                    required
                  />
                </div>

                <div className="register-field">
                  <label htmlFor="email">Email address *</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="doctor@example.com"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>

                <div className="register-field">
                  <label htmlFor="phone">
                    Phone number <span>(Optional)</span>
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    placeholder="+221 ..."
                    value={form.phone}
                    onChange={handleChange}
                    autoComplete="tel"
                  />
                </div>
              </div>
            </section>

            {/* PROFESSIONAL INFORMATION */}
            <section className="register-form-section">
              <div className="register-section-heading">
                <span>02</span>
                <div>
                  <h3>Professional information</h3>
                  <p>Set up your medical practice details.</p>
                </div>
              </div>

              <div className="register-input-grid">
                <div className="register-field">
                  <label htmlFor="specialty">Specialty *</label>
                  <input
                    id="specialty"
                    name="specialty"
                    type="text"
                    placeholder="e.g. General Dentistry"
                    value={form.specialty}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="register-field">
                  <label htmlFor="clinicName">Clinic name *</label>
                  <input
                    id="clinicName"
                    name="clinicName"
                    type="text"
                    placeholder="Your clinic name"
                    value={form.clinicName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="register-field register-field-full">
                  <label htmlFor="consultationPrice">
                    Consultation fee <span>(Optional)</span>
                  </label>
                  <input
                    id="consultationPrice"
                    name="consultationPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Enter your consultation fee"
                    value={form.consultationPrice}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </section>

            {/* SECURITY */}
            <section className="register-form-section">
              <div className="register-section-heading">
                <span>03</span>
                <div>
                  <h3>Account security</h3>
                  <p>Create a password for your account.</p>
                </div>
              </div>

              <div className="register-input-grid">
                <div className="register-field">
                  <label htmlFor="password">Password *</label>
                  <div className="register-password-wrapper">
                    <input
                      id="password"
                      name="password"
                      type={showPasswords ? "text" : "password"}
                      placeholder="Create a password"
                      value={form.password}
                      onChange={handleChange}
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      className="register-password-toggle"
                      onClick={() => setShowPasswords(!showPasswords)}
                      aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                    >
                      {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <div className="register-field">
                  <label htmlFor="confirmPassword">
                    Confirm password *
                  </label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showPasswords ? "text" : "password"}
                    placeholder="Confirm your password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                </div>
              </div>
            </section>

            {error && (
              <div className="register-error" role="alert">
                {error}
              </div>
            )}

            <div className="register-submit-area">
              <button
                type="submit"
                className="register-submit-button"
                disabled={loading}
              >
                {loading ? "Creating your account..." : "Create account"}
                {!loading && <span>→</span>}
              </button>

              <p>
                By creating your account, you agree to use DentalCare
                responsibly and protect your account credentials.
              </p>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
