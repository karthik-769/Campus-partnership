import React from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../services/api.js";

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError("");
    try { const result = await login(email, password); localStorage.setItem("campusiq-token", result.token); localStorage.setItem("campusiq-user", JSON.stringify(result.user)); onLogin(result.user); navigate("/dashboard"); }
    catch (err) { setError(err.response?.data?.error || "Sign in failed"); }
    finally { setBusy(false); }
  }
  return (
    <main className="login">
      <form className="card" onSubmit={submit}>
        <strong className="brand">CampusIQ</strong>
        <h1>Welcome back</h1>
        <p className="muted">Sign in to manage college partnerships.</p>
        {error && <div className="banner error">{error}</div>}
        <label><span>Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></label>
        <label><span>Password</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        <button className="button primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
