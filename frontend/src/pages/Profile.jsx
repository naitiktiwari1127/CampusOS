import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Profile() {
  const [p, setP] = useState(null);
  useEffect(() => { api("/profile").then(setP); }, []);
  if (!p) return <p>Loading...</p>;

  const a = p.attendance;
  const stats = [
    ["Courses", p.courses],
    ["Tasks done", p.tasks.done],
    ["Tasks pending", p.tasks.pending],
    ["Tasks overdue", p.tasks.overdue],
  ];

  return (
    <>
      <h1>Profile</h1>
      <div className="card profile-head">
        <div className="avatar">{p.name.charAt(0).toUpperCase()}</div>
        <div>
          <h2 style={{ margin: 0 }}>{p.name}</h2>
          <span className="muted">{p.email}</span>
        </div>
      </div>

      <div className="grid4">
        {stats.map(([label, n]) => (
          <div className="card" key={label}><span className="muted">{label}</span><b className="big">{n}</b></div>
        ))}
      </div>

      <div className="card">
        <h3>Attendance summary</h3>
        {a.total === 0 ? (
          <p className="muted">No attendance marked yet. Mark yourself present from the Dashboard.</p>
        ) : (
          <>
            <p><b className="big">{a.percent}%</b> <span className="muted">present over {a.total} marked day{a.total === 1 ? "" : "s"}</span></p>
            <div className="bar" role="img" aria-label={`${a.percent}% attendance`}><div style={{ width: `${a.percent}%` }} /></div>
            <p className="muted">{a.present} present, {a.absent} absent</p>
          </>
        )}
      </div>
    </>
  );
}