import { useEffect, useState } from "react";
import { api } from "../api.js";

// One reusable page: list + add form + delete. Used for Courses, Events, etc.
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
            <div>{show.map((k) => <span key={k} className="cell">{it[k]}</span>)}</div>
            <button className="link" onClick={() => remove(it.id)}>Delete</button>
          </div>
        ))}
      </div>
    </>
  );
}
