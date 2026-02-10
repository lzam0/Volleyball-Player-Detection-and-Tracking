import { useContext } from "react";
import { Link } from "react-router-dom";
import "../styles/Navbar.css";
import { AuthContext } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  console.log("Navbar user:", user);

  const handleLogout = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/logout", {
        method: "POST",
        credentials: "include",
      });

      if (res.ok) {
        logout();
      } else {
        console.error("Logout failed");
      }
    } catch (err) {
      console.error(err)
    }
  };

  return (
    <nav className="navbar">
      <div className="nav-left">
        <div className="navbar-logo">UseCV</div>
        <ul className="navbar-links">
          <li><Link to="/">Home</Link></li>

          {!user && (
            <li><Link to="/Login">Login</Link></li>
          )}

          {user && (
            <>
              <li><Link to="/Training">Training</Link></li>
              <li><Link to="/Analyse">Analyse</Link></li>
            </>
          )}
        </ul>
      </div>

      <div className="nav-right">
        {user && (
          <div className="navbar-user" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <p>Logged in as: <b>{user.first_name} {user.last_name}</b></p>
            <button onClick={handleLogout}>Logout</button>
          </div>
        )}
      </div>

    </nav>
  );
}

