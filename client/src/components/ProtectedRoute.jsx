import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user } = useContext(AuthContext);

  // If no user is logged in, redirect to login
  if (!user) {
    return <Navigate to="/Login" replace />;
  }

  // Otherwise, render the protected page
  return children;
}
