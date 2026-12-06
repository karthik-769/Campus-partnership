import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./styles.css";

import AppLayout from "./layouts/AppLayout.jsx";
import AgentPage from "./pages/AgentPage.jsx";
import CollegeDetailsPage from "./pages/CollegeDetailsPage.jsx";
import CollegeListPage from "./pages/CollegeListPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import FollowUpsPage from "./pages/FollowUpsPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MatchesPage from "./pages/MatchesPage.jsx";
import PlacementsPage from "./pages/PlacementsPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";

function App() {
  const [user, setUser] = React.useState(() => JSON.parse(localStorage.getItem("campusiq-user") || "null"));
  function logout() { localStorage.removeItem("campusiq-token"); localStorage.removeItem("campusiq-user"); setUser(null); }
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={setUser} />} />
      <Route element={user ? <AppLayout user={user} onLogout={logout} /> : <Navigate to="/login" replace />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/agent" element={<AgentPage />} />
        <Route path="/colleges" element={<CollegeListPage />} />
        <Route path="/colleges/:id" element={<CollegeDetailsPage />} />
        <Route path="/matches" element={<MatchesPage />} />
        <Route path="/placements" element={<PlacementsPage />} />
        <Route path="/followups" element={<FollowUpsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>
);
