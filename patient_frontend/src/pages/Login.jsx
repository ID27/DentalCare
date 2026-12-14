
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Heart,
  ShieldCheck,
  CalendarDays,
  Stethoscope,
  Mail,
  LockKeyhole,
  ArrowRight,
} from "lucide-react";
import { apiRequest } from "../services/api";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const successMessage = location.state?.message;

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

      await apiRequest("/auth/patient/login", {
        method: "POST",
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
        }),
      });

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-container">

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
              WELCOME BACK
            </span>

            <h1>
              Your dental health journey continues here.
            </h1>

            <p>
              Access your appointments, connect with dental professionals
              and stay on top of your dental care.
            </p>

            <div className="visual-features">
              <div>
                <div className="feature-icon">
                  <CalendarDays size={19} />
                </div>
                <div>
                  <strong>Manage your appointments</strong>
                  <span>Keep track of your upcoming visits.</span>
                </div>
              </div>

              <div>
                <div className="feature-icon">
                  <ShieldCheck size={19} />
                </div>
                <div>
                  <strong>Your care in one place</strong>
                  <span>Access your personal dental information.</span>
                </div>
              </div>
            </div>
          </div>

          <div className="visual-footer">
            Your smile. Your health. Your DentalCare.
          </div>
        </section>

        <section className="auth-form-section">
          <div className="auth-form-wrapper">

            <div className="mobile-brand">
              <div className="brand-icon">
                <Stethoscope size={22} />
              </div>
              <span>DentalCare</span>
            </div>

            <div className="form-heading">
              <span className="form-eyebrow">WELCOME BACK</span>
              <h2>Sign in to your account</h2>
              <p>
                Enter your details to access your DentalCare dashboard.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">

              {successMessage && (
                <div className="auth-success">
                  {successMessage}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="email">Email address</label>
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
                <label htmlFor="password">Password</label>
                <div className="input-wrapper">
                  <LockKeyhole size={18} />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="current-password"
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
                {loading ? "Signing in..." : "Sign in"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="auth-switch">
              Don't have an account?
              <Link to="/register"> Create one</Link>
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

export default Login;
