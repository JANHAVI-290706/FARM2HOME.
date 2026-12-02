
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  Leaf,
  Users,
  Truck,
  ArrowRight,
} from "lucide-react";

import farmerImage from "../assets/farmer.png";
import farmBackground from "../assets/farm-background.png";
import authService from "../services/authService";
import "../styles/Login.css";

function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await authService.login({
        email: email.trim(),
        password,
      });

      authService.saveSession(response);

      const role = response.user.role;

      if (role === "customer") {
        navigate("/customer-dashboard");
      } else if (role === "farmer") {
        navigate("/farmer-dashboard");
      } else if (role === "admin") {
        navigate("/admin-dashboard");
      } else {
        authService.logout();
        setError("Your account has an invalid role.");
      }
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <header className="login-navbar">
        <Link to="/home" className="login-navbar-logo">
          <Leaf size={38} />
          <span>FARM2HOME</span>
        </Link>

        <div className="login-navbar-actions">
          <Link to="/login" className="nav-login-btn">
            Login
          </Link>
          <Link to="/signup" className="nav-signup-btn">
            Sign Up
          </Link>
        </div>
      </header>

      <main className="login-main">
        <section className="login-visual">
          <img
            src={farmBackground}
            alt=""
            className="login-farm-background"
          />

          <img
            src={farmerImage}
            alt="Farmer holding fresh produce"
            className="login-farmer"
          />

          <div className="login-visual-features">
            <div>
              <span className="visual-icon">
                <Leaf size={28} />
              </span>
              <p>Fresh<br />Produce</p>
            </div>

            <div>
              <span className="visual-icon">
                <Users size={28} />
              </span>
              <p>Direct from<br />Farmers</p>
            </div>

            <div>
              <span className="visual-icon">
                <Truck size={28} />
              </span>
              <p>Reliable<br />Delivery</p>
            </div>
          </div>
        </section>

        <section className="login-card-section">
          <div className="login-card">
            <h1>
              Welcome Back <Leaf size={34} />
            </h1>

            <p className="login-card-subtitle">Login to continue</p>

            <form onSubmit={handleSubmit}>
              <div className="login-input-group">
                <label>Email Address</label>

                <div className="login-input-wrapper">
                  <Mail size={20} />
                  <input
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="login-input-group">
                <label>Password</label>

                <div className="login-input-wrapper">
                  <Lock size={20} />

                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="login-password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <div className="login-form-options">
                <label className="login-remember">
                  <input type="checkbox" />
                  <span>Remember me</span>
                </label>

                <Link to="/forgot-password">Forgot Password?</Link>
              </div>

              {error && (
                <p role="alert" className="login-error-message">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="main-login-button"
                disabled={loading}
              >
                {loading ? "Logging in..." : "Login"}
                {!loading && <ArrowRight size={22} />}
              </button>
            </form>

            <div className="login-divider">
              <span></span>
              <p>OR</p>
              <span></span>
            </div>

            <button
              type="button"
              className="google-login-button"
              onClick={() =>
                setError("Google login is not configured yet.")
              }
            >
              <span className="google-letter">G</span>
              Continue with Google
            </button>

            <div className="login-signup-box">
              Don't have an account?
              <Link to="/signup">Sign Up</Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Login;
