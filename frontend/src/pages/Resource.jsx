import { useEffect, useState } from "react";
import { api } from "../api.js";

// Today as "YYYY-MM-DD" in the student's own timezone
function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Works out how urgent an assignment is
function dueStatus(item) {
  if (item.done) return { kind: "done", label: "Done" };
  if (!item.due) return { kind: "none", label: "" };
  const days = Math.round((new Date(item.due) - new Date(todayStr())) / 86400000);
  if (days < 0) return { kind: "overdue", label: `Overdue by ${-days} day${days === -1 ? "" : "s"}` };
  if (days === 0) return { kind: "soon", label: "Due today" };
  if (days <= 3) return { kind: "soon", label: `Due in ${days} day${days === 1 ? "" : "s"}` };
  return { kind: "none", label: `Due in ${days} days` };
}

const BADGE = { overdue: "red", soon: "amber", done: "green", none: "" };

// One reusable page: list + add form + delete. Used for Courses, Events, etc.
// The backend only returns this student's own items.
export default function Resource({ path, title, fields, show }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({});
  const [err, setErr] = useState("");

  const load = () => api(`/${path}`).then(setItems);
  useEffect(() => { setForm({}); load(); }, [path]);

  async function add(e) {
    e.preventDefault();
    setErr("");
    try {
      const body = { ...form };
      if (fields.includes("credits") && body.credits) body.credits = Number(body.credits);
      await api(`/${path}`, { method: "POST", body });
      setForm({});
      load();
    } catch (e) { setErr(e.message); }
  }

  async function remove(id) {
    await api(`/${path}/${id}`, { method: "DELETE" });
    load();
  }

  async function toggle(id) {
    await api(`/assignments/${id}/toggle`, { method: "POST" });
    load();
  }

  // Assignments: pending first, earliest due date first, finished ones at the bottom
  const list = path === "assignments"
    ? [...items].sort((a, b) => (a.done - b.done) || (a.due || "9999").localeCompare(b.due || "9999"))
    : items;

  return (
    <>
      <h1>{title}</h1>
      <form className="card formrow" onSubmit={add}>
        {fields.map((f) => (
          <input
            key={f}
            type={f === "due" || f === "date" ? "date" : "text"}
            placeholder={f}
            title={f}
            aria-label={f}
            value={form[f] || ""}
            onChange={(e) => setForm({ ...form, [f]: e.target.value })}
          />
        ))}
        <button className="btn">Add</button>
      </form>
      {err && <p className="err">{err}</p>}
      <div className="card">
        {list.length === 0 && <p className="muted">Nothing here yet. Use the form above to add the first one.</p>}
        {list.map((it) => {
          const st = path === "assignments" ? dueStatus(it) : null;
          return (
            <div className={`row ${st && (st.kind === "overdue" || st.kind === "soon") ? st.kind : ""}`} key={it.id}>
              <div style={{ textDecoration: it.done ? "line-through" : "none", opacity: it.done ? 0.55 : 1 }}>
                {path === "assignments" && (
                  <input
                    type="checkbox"
                    checked={!!it.done}
                    onChange={() => toggle(it.id)}
                    aria-label="Mark as done"
                    style={{ flex: "none", minWidth: 0, marginRight: 12 }}
                  />
                )}
                {show.map((k) => <span key={k} className="cell">{it[k]}</span>)}
              </div>
              <div>
                {st && st.label && <span className={`badge ${BADGE[st.kind]}`}>{st.label}</span>}
                <button className="link" onClick={() => remove(it.id)}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}