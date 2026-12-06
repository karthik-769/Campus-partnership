import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

const links = [
  ["/dashboard", "Overview"],
  ["/agent", "Run agent"],
  ["/colleges", "Colleges"],
  ["/matches", "Matches"],
  ["/placements", "Placements"],
  ["/followups", "Follow-ups"],
  ["/settings", "Scoring"]
];

export default function AppLayout({ user, onLogout }) {
  const navigate = useNavigate();
  function signOut() { onLogout(); navigate("/login"); }
  return (
    <div className="shell">
      <aside className="sidebar">
        <strong className="brand">CampusIQ</strong>
        <nav aria-label="Primary">
          {links.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
        <div className="account">
          <span title={user?.email}>{user?.email || "Administrator"}</span>
          <button type="button" className="link-button" onClick={signOut}>Sign out</button>
        </div>
      </aside>
      <main className="content"><Outlet /></main>
    </div>
  );
}
