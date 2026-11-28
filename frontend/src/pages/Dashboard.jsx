import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { api } from "../api.js";

function AttendanceChart({ data }) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const pts = data.map((v, i) => `${30 + i * 50},${110 - v}`).join(" ");
  return (
    <svg viewBox="0 0 360 130" className="chart">
      <polyline points={pts} fill="none" stroke="#2563eb" strokeWidth="2" />
      {data.map((v, i) => (
        <g key={i}>
          <circle cx={30 + i * 50} cy={110 - v} r="3.5" fill="#2563eb" />
          <text x={30 + i * 50} y="126" textAnchor="middle" fontSize="9" fill="#64748b">{days[i]}</text>
        </g>
      ))}
    </svg>
  );
}

export default function Dashboard() {
  const { user } = useOutletContext();
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [notes, setNotes] = useState([]);

  const loadStats = () => api("/dashboard").then(setStats);

  useEffect(() => {
    loadStats();
    api("/events").then(setEvents);
    api("/announcements").then(setNotes); // "announcements" is the API path; the UI calls them Notes
  }, []);

  async function mark(present) {
    await api("/attendance/mark", { method: "POST", body: { present } });
    loadStats();
  }

  if (!stats) return <p>Loading...</p>;
  const cards = [
    ["Courses", stats.courses], ["Pending assignments", stats.assignments],
    ["Upcoming events", stats.events], ["Notes", stats.announcements],
  ];

  return (
    <>
      <h1>Welcome back, {user.name}!</h1>
      <p className="muted">Here's what's on your plate today.</p>
      <div className="grid4">
        {cards.map(([label, n]) => (
          <div className="card" key={label}><span className="muted">{label}</span><b className="big">{n}</b></div>
        ))}
      </div>
      <div className="grid2">
        <div className="card">
          <h3>Attendance this week</h3>
          <AttendanceChart data={stats.attendance} />
          <button className="btn" onClick={() => mark(true)}>Mark me present today</button>{" "}
          <button className="link" onClick={() => mark(false)}>Mark absent</button>
        </div>
        <div className="card">
          <h3>Upcoming events</h3>
          {events.length === 0 && <p className="muted">No events yet. Add one from the Events page.</p>}
          {events.slice(0, 4).map((e) => (
            <div className="row" key={e.id}><div><b>{e.title}</b><br /><small className="muted">{e.date} {e.time}</small></div><span className="tag">{e.tag}</span></div>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>Recent notes</h3>
        {notes.length === 0 && <p className="muted">No notes yet. Add one from the Notes page.</p>}
        {notes.slice(0, 4).map((n) => (
          <div className="row" key={n.id}><div><b>{n.title}</b><br /><small className="muted">{n.body}</small></div><small className="muted">{n.created}</small></div>
        ))}
      </div>
    </>
  );
}
