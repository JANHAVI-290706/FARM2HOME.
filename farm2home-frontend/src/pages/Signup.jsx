
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Leaf,
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
} from "lucide-react";

import farmBackground from "../assets/farm-background.png";
import authService from "../services/authService";
import "../styles/Signup.css";

function Signup() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: "customer",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !formData.fullName.trim() ||
      !formData.email.trim() ||
      !formData.phone.trim() ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError("Please fill in all the fields.");
      return;
    }

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await authService.register({
        name: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
        role: formData.role,
      });

      setSuccess(
        response.message || "Account created successfully! Please log in."
      );

      setFormData({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
        role: "customer",
      });

      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="signup-page">
      <header className="signup-header">
        <Link to="/home" className="signup-brand">
          <Leaf size={43} strokeWidth={1.8} />
          <span>FARM2HOME</span>
        </Link>

        <nav className="signup-header-actions">
          <Link to="/login" className="signup-header-login">
            Login
          </Link>

          <Link to="/signup" className="signup-header-register">
            Sign Up
          </Link>
        </nav>
      </header>

      <main className="signup-main">
        <section className="signup-visual">
          <div className="signup-decorative-leaf signup-leaf-one">
            <Leaf size={65} />
          </div>

          <div className="signup-message">
            <p className="signup-message-small">GROW WITH US</p>

            <h1>
              Good Food,
              <br />
              Brighter
              <br />
              Futures
            </h1>

            <div className="signup-message-line"></div>

            <p className="signup-message-description">
              Fresh from the farm,
              <br />
              delivered with care.
            </p>
          </div>

          <div className="signup-farm-image-wrapper">
            <img
              src={farmBackground}
              alt="Green farmland and nature"
              className="signup-farm-image"
            />
          </div>

          <div className="signup-decorative-leaf signup-leaf-two">
            <Leaf size={48} />
          </div>
        </section>

        <section className="signup-form-section">
          <div className="signup-card">
            <div className="signup-card-logo">
              <Leaf size={43} strokeWidth={1.8} />
            </div>

            <h2>Create Your Account</h2>

            <p className="signup-subtitle">
              Join FARM2HOME and discover fresh goodness.
            </p>

            <form onSubmit={handleSubmit} noValidate>
              <div className="signup-input-wrapper">
                <UserRound size={21} />
                <input
                  type="text"
                  name="fullName"
                  placeholder="Full Name"
                  aria-label="Full Name"
                  autoComplete="name"
                  value={formData.fullName}
                  onChange={handleChange}
                />
              </div>

              <div className="signup-input-wrapper">
                <Mail size={21} />
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  aria-label="Email Address"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>

              <div className="signup-input-wrapper">
                <Phone size={21} />
                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone Number"
                  aria-label="Phone Number"
                  autoComplete="tel"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="signup-input-wrapper">
                <UserRound size={21} />
                <select
                  name="role"
                  aria-label="Account Type"
                  value={formData.role}
                  onChange={handleChange}
                >
                  <option value="customer">Register as Customer</option>
                  <option value="farmer">Register as Farmer</option>
                </select>
              </div>

              <div className="signup-input-wrapper">
                <LockKeyhole size={21} />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Password"
                  aria-label="Password"
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChange}
                />

                <button
                  type="button"
                  className="signup-eye-button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
                </button>
              </div>

              <div className="signup-input-wrapper">
                <LockKeyhole size={21} />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="Confirm Password"
                  aria-label="Confirm Password"
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                />

                <button
                  type="button"
                  className="signup-eye-button"
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={21} />
                  ) : (
                    <Eye size={21} />
                  )}
                </button>
              </div>

              {error && (
                <p className="signup-message-error" role="alert">
                  {error}
                </p>
              )}

              {success && (
                <p className="signup-message-success" role="status">
                  {success}
                </p>
              )}

              <button
                type="submit"
                className="signup-submit-button"
                disabled={loading}
              >
                {loading ? "Creating Account..." : "Create Account"}
              </button>
            </form>

            <div className="signup-divider">
              <span></span>
              <p>OR</p>
              <span></span>
            </div>

            <button
              type="button"
              className="signup-google-button"
              onClick={() =>
                setError("Google sign-up is not configured yet.")
              }
            >
              <span className="signup-google-letter">G</span>
              Continue with Google
            </button>

            <p className="signup-login-prompt">
              Already have an account?
              <Link to="/login">Login</Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Signup;
