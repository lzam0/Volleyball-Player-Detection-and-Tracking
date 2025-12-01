import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

// Context
import { AuthContext } from "../context/AuthContext";

// CSS
import "../styles/Login.css";
import "../App.css";
import { useContext } from "react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      // send login request to server
      const response = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      // parse JSON response
      const data = await response.json();

      // store token data in local storage
      if (data.token) {
        localStorage.setItem("token", data.token);
      }

      // if response not ok, throw error
      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      // Store user in context
      login(data.user); 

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
