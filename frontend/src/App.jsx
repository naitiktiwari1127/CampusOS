import { useEffect, useState } from "react";
import { Routes, Route, Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";
import { api } from "./api.js";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Resource from "./pages/Resource.jsx";
import Profile from "./pages/Profile.jsx";

// Each list page is just a config: API path, title, and form fields.
const pages = {
  courses: { title: "Courses", fields: ["name", "code", "credits"], show: ["name", "code", "credits"] },
  assignments: { title: "Assignments", fields: ["title", "course", "due"], show: ["title", "course", "due"] },
  events: { title: "Events", fields: ["title", "date", "time", "tag"], show: ["title", "date", "time", "tag"] },
  // "announcements" is the API path; students see it as Notes
  announcements: { title: "Notes", fields: ["title", "body"], show: ["title", "body", "created"] },
};

function Layout() {
  const [user, setUser] = useState(null);
  const nav = useNavigate();
  useEffect(() => { api("/me").then(setUser).catch(() => nav("/login")); }, []);
  const logout = () => { localStorage.removeItem("token"); nav("/login"); };
  if (!user) return null;
  return (
    <div className="shell">
      <aside className="side">
        <h2>CampusOS</h2>
        <NavLink to="/" end>Dashboard</NavLink>
        {Object.entries(pages).map(([path, p]) => (
          <NavLink key={path} to={`/${path}`}>{p.title}</NavLink>
        ))}
        <NavLink to="/profile">Profile</NavLink>
        <button className="link" onClick={logout}>Log out</button>
      </aside>
      <main className="main">
        <header><span>Signed in as {user.name}</span></header>
        <Outlet context={{ user }} />
      </main>
    </div>
  );
}

function Protected() {
  return localStorage.getItem("token") ? <Layout /> : <Navigate to="/login" />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected />}>
        <Route index element={<Dashboard />} />
        <Route path="profile" element={<Profile />} />
        {Object.entries(pages).map(([path, cfg]) => (
          <Route key={path} path={path} element={<Resource path={path} {...cfg} />} />
        ))}
      </Route>
    </Routes>
  );
}