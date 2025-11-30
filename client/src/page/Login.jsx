import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/Login.css";
import "../App.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      const response = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      setSuccess("Login successful!");
      navigate("/Training");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="app-container">
        <h1>Login</h1>
        <div className="large-widget">
            <form onSubmit={handleLogin} className="login-form">
            {/* Email */}
            <label>Email</label>
            <input
                type="email"
                value={email}
                placeholder="Enter email"
                onChange={(e) => setEmail(e.target.value)}
                required
            />

            {/* Password */}
            <label>Password</label>
            <input
                type="password"
                value={password}
                placeholder="Enter password"
                onChange={(e) => setPassword(e.target.value)}
                required
            />

            {/* Submit button */}
            <button type="submit" className="submit-button">
                Login
            </button>
            </form>

            {/* Error message */}
            {error && <p className="error-text">{error}</p>}

            {/* Success message */}
            {success && <p className="success-text">{success}</p>}

            {/* Optional - Link to signup page */}
            <p>
            Don’t have an account? <Link to="/Signup">Create one</Link>
            </p>
        </div>
    </div>
  );
}
