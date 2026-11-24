import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function Login() {
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const nav = useNavigate();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr("");
    try {
      if (mode === "register") await api("/auth/register", { method: "POST", body: f });
      const data = await api("/auth/login", { method: "POST", form: { username: f.email, password: f.password } });
      localStorage.setItem("token", data.access_token);
      nav("/");
    } catch (e) { setErr(e.message); }
  }

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <h2>CampusOS</h2>
        {mode === "register" && <input placeholder="Full name" value={f.name} onChange={set("name")} required />}
        <input type="email" placeholder="Email" value={f.email} onChange={set("email")} required />
        <input type="password" placeholder="Password" value={f.password} onChange={set("password")} required />
        {err && <p className="err">{err}</p>}
        <button className="btn">{mode === "login" ? "Log in" : "Create account"}</button>
        <button type="button" className="link" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "New here? Create an account" : "Have an account? Log in"}
        </button>
      </form>
    </div>
  );
}
