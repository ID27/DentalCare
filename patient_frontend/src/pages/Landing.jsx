
import {
  Stethoscope,
  CalendarDays,
  UserRound,
  Heart,
  ShieldCheck,
  Clock,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { Link } from "react-router-dom";

function Landing() {
  return (
    <div className="landing-page">
      {/* NAVBAR */}
      <header className="landing-navbar">
        <Link to="/" className="landing-brand">
          <div className="landing-brand-icon">
            <Stethoscope size={23} />
          </div>
          <span>DentalCare</span>
        </Link>

        <nav className="landing-nav-links">
          <a href="#features">Features</a>
          <a href="#about">About us</a>
        </nav>

        <div className="landing-nav-actions">
          <Link to="/login" className="landing-login-link">
            Log in
          </Link>
          <Link to="/register" className="landing-register-button">
            Get Started
            <ArrowRight size={16} />
          </Link>
        </div>
      </header>

      {/* HERO */}
      <main>
        <section className="landing-hero">
          <div className="landing-hero-content">
            <span className="landing-eyebrow">
              <Heart size={15} />
              YOUR SMILE, OUR PRIORITY
            </span>

            <h1>
              A healthier smile
              <br />
              starts with <span>better care.</span>
            </h1>

            <p>
              Managing your dental health should be simple.
              Discover dentists, book appointments, and keep
              track of your dental care all in one place.
            </p>

            <div className="landing-hero-actions">
              <Link to="/register" className="landing-primary-button">
                Create your account
                <ArrowRight size={18} />
              </Link>

              <Link to="/login" className="landing-secondary-button">
                I already have an account
              </Link>
            </div>

            <div className="landing-trust-note">
              <ShieldCheck size={17} />
              <span>Simple, secure and convenient dental care management.</span>
            </div>
          </div>

          <div className="landing-hero-visual">
            <div className="landing-decoration landing-decoration-one" />
            <div className="landing-decoration landing-decoration-two" />

            <div className="landing-visual-card">
              <div className="landing-visual-top">
                <div className="landing-visual-icon">
                  <Stethoscope size={25} />
                </div>
                <span>DentalCare</span>
                <CheckCircle2 size={20} />
              </div>

              <div className="landing-tooth-illustration">
                <Heart size={76} strokeWidth={1.2} />
              </div>

              <h3>Your dental health matters.</h3>
              <p>Take control of your dental appointments.</p>

              <div className="landing-visual-appointment">
                <div className="landing-appointment-icon">
                  <CalendarDays size={20} />
                </div>
                <div>
                  <strong>Appointments made simple</strong>
                  <span>Book and manage your visits.</span>
                </div>
                <ArrowRight size={18} />
              </div>
            </div>

            <div className="landing-floating-card">
              <div className="landing-floating-icon">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <strong>Stay organized</strong>
                <span>Your care, in one place.</span>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="landing-features" id="features">
          <div className="landing-section-heading">
            <span className="landing-eyebrow">WHAT WE OFFER</span>
            <h2>Dental care, made easier.</h2>
            <p>
              Everything you need to manage your dental appointments
              without unnecessary complications.
            </p>
          </div>

          <div className="landing-feature-grid">
            <article className="landing-feature-card">
              <div className="landing-feature-icon">
                <UserRound size={25} />
              </div>
              <h3>Find your dentist</h3>
              <p>
                Explore available dental professionals and discover
                the right dentist for your needs.
              </p>
            </article>

            <article className="landing-feature-card">
              <div className="landing-feature-icon">
                <CalendarDays size={25} />
              </div>
              <h3>Book appointments</h3>
              <p>
                Choose an available time and request your dental
                appointment conveniently online.
              </p>
            </article>

            <article className="landing-feature-card">
              <div className="landing-feature-icon">
                <Clock size={25} />
              </div>
              <h3>Track your visits</h3>
              <p>
                Keep track of upcoming appointments and review
                your previous visits.
              </p>
            </article>

            <article className="landing-feature-card">
              <div className="landing-feature-icon">
                <ShieldCheck size={25} />
              </div>
              <h3>Access your reports</h3>
              <p>
                View consultation reports and instructions shared
                by your dentist after completed appointments.
              </p>
            </article>
          </div>
        </section>

        {/* ABOUT */}
        <section className="landing-about" id="about">
          <div className="landing-about-icon">
            <Heart size={35} />
          </div>

          <div className="landing-about-content">
            <span className="landing-eyebrow">ABOUT DENTALCARE</span>
            <h2>More organized care. More peace of mind.</h2>
            <p>
              DentalCare brings patients and dental professionals
              together through a simple appointment management
              platform. From discovering dentists to reviewing
              consultation reports, your dental journey is easier
              to follow.
            </p>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="landing-cta">
          <div>
            <span>READY TO GET STARTED?</span>
            <h2>Your next step towards better dental care.</h2>
            <p>Create your patient account and start managing
              your appointments with DentalCare.</p>
          </div>

          <Link to="/register" className="landing-cta-button">
            Join DentalCare
            <ArrowRight size={18} />
          </Link>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="landing-footer">
        <Link to="/" className="landing-brand">
          <div className="landing-brand-icon">
            <Stethoscope size={20} />
          </div>
          <span>DentalCare</span>
        </Link>

        <p>DentalCare · Your smile matters.</p>

        <div>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
