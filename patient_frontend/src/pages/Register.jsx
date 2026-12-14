
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Heart,
  ShieldCheck,
  CalendarDays,
  Stethoscope,
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { apiRequest } from "../services/api";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.email.trim() ||
      !form.password
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (form.password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      await apiRequest("/auth/patient/register", {
        method: "POST",
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          password: form.password,
        }),
      });

      navigate("/login", {
        state: {
          message: "Your account has been created successfully. You can now sign in.",
        },
      });
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-container">

        {/* Left branding panel */}
        <section className="auth-visual">
          <div className="auth-brand">
            <div className="brand-icon">
              <Stethoscope size={23} />
            </div>
            <span>DentalCare</span>
          </div>

          <div className="visual-content">
            <span className="visual-tag">
              <Heart size={15} />
              YOUR SMILE MATTERS
            </span>

            <h1>
              A healthier smile starts with the right care.
            </h1>

            <p>
              Discover trusted dental professionals, book appointments
              and keep track of your dental care, all in one place.
            </p>

            <div className="visual-features">
              <div>
                <div className="feature-icon">
                  <CalendarDays size={19} />
                </div>
                <div>
                  <strong>Easy appointment booking</strong>
                  <span>Find a convenient time for your visit.</span>
                </div>
              </div>

              <div>
                <div className="feature-icon">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <strong>Your care, organized</strong>
                  <span>Keep your appointments and reports together.</span>
                </div>
              </div>
            </div>
          </div>

          <div className="visual-footer">
            Your smile. Your health. Your DentalCare.
          </div>
        </section>

        {/* Registration form */}
        <section className="auth-form-section">
          <div className="auth-form-wrapper">

            <div className="mobile-brand">
              <div className="brand-icon">
                <Stethoscope size={22} />
              </div>
              <span>DentalCare</span>
            </div>

            <div className="form-heading">
              <span className="form-eyebrow">GET STARTED</span>
              <h2>Create your account</h2>
              <p>
                Join DentalCare and take control of your dental health.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">

              <div className="name-grid">
                <div className="form-group">
                  <label htmlFor="firstName">First name *</label>
                  <div className="input-wrapper">
                    <UserRound size={18} />
                    <input
                      id="firstName"
                      name="firstName"
                      type="text"
                      placeholder="First name"
                      value={form.firstName}
                      onChange={handleChange}
                      autoComplete="given-name"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="lastName">Last name *</label>
                  <div className="input-wrapper">
                    <UserRound size={18} />
                    <input
                      id="lastName"
                      name="lastName"
                      type="text"
                      placeholder="Last name"
                      value={form.lastName}
                      onChange={handleChange}
                      autoComplete="family-name"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="email">Email address *</label>
                <div className="input-wrapper">
                  <Mail size={18} />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="phone">
                  Phone number <span className="optional">(optional)</span>
                </label>
                <div className="input-wrapper">
                  <Phone size={18} />
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    placeholder="+221 77 000 00 00"
                    value={form.phone}
                    onChange={handleChange}
                    autoComplete="tel"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="password">Password *</label>
                <div className="input-wrapper">
                  <LockKeyhole size={18} />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="At least 8 characters"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm password *</label>
                <div className="input-wrapper">
                  <LockKeyhole size={18} />
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Enter your password again"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="auth-error">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? "Creating account..." : "Create account"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="auth-switch">
              Already have an account?
              <Link to="/login"> Sign in</Link>
            </div>

            <div className="auth-security">
              <ShieldCheck size={16} />
              Your information is protected and kept secure.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Register;
