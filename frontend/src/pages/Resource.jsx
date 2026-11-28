import { useEffect, useState } from "react";
import { api } from "../api.js";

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

  return (
    <>
      <h1>{title}</h1>
      <form className="card formrow" onSubmit={add}>
        {fields.map((f) => (
          <input key={f} placeholder={f} value={form[f] || ""} onChange={(e) => setForm({ ...form, [f]: e.target.value })} />
        ))}
        <button className="btn">Add</button>
      </form>
      {err && <p className="err">{err}</p>}
      <div className="card">
        {items.length === 0 && <p className="muted">Nothing here yet. Use the form above to add the first one.</p>}
        {items.map((it) => (
          <div className="row" key={it.id}>
            <div style={{ textDecoration: it.done ? "line-through" : "none", opacity: it.done ? 0.55 : 1 }}>
              {path === "assignments" && (
                <input
                  type="checkbox"
                  checked={!!it.done}
                  onChange={() => toggle(it.id)}
                  style={{ flex: "none", minWidth: 0, marginRight: 12 }}
                />
              )}
              {show.map((k) => <span key={k} className="cell">{it[k]}</span>)}
            </div>
            <button className="link" onClick={() => remove(it.id)}>Delete</button>
          </div>
        ))}
      </div>
    </>
  );
}
