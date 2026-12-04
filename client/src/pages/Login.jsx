import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth";
import { btn, Err, Icon, input } from "../ui";

const DEMO = [["Admin", "admin@rbtms.test"], ["Manager", "maya@rbtms.test"], ["Employee", "esha@rbtms.test"], ["Inactive", "ivan@rbtms.test"]];
const FEATURES = ["Role-based dashboards for every team member", "Permissions enforced on the server, not just the UI", "Assign, track and discuss tasks in one place"];

export default function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setErr(""); setBusy(true);
    try { await login(email, password); } catch (ex) { setErr(ex.message); setBusy(false); }
  };
  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-sidebar via-indigo-900 to-primary text-white p-14 flex-col justify-between">
        <div className="flex items-center gap-2 text-xl font-bold"><Icon name="shield" className="w-7 h-7" /> RBTMS</div>
        <div>
          <h2 className="text-4xl font-bold leading-tight">Role-Based Task<br />Management System</h2>
          <ul className="mt-8 space-y-4 text-indigo-100">
            {FEATURES.map((f) => <li key={f} className="flex items-start gap-3"><Icon name="check" className="w-5 h-5 mt-0.5 text-emerald-300" />{f}</li>)}
          </ul>
        </div>
        <p className="text-sm text-indigo-200">Admin · Manager · Employee</p>
      </div>
      <div className="flex-1 flex items-center justify-center p-6">
        <form onSubmit={submit} className="pop w-full max-w-sm space-y-4">
          <h1 className="text-3xl font-bold">Welcome back</h1>
          <p className="text-slate-500 text-sm">Sign in to continue to your workspace</p>
          <Err text={err} />
          <input className={`${input} w-full`} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className={`${input} w-full`} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className={`${btn} w-full py-2.5`} disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          <div className="border-t pt-4 text-xs text-slate-500">
            Try a demo account (password <code>Password@123</code>):
            <div className="flex flex-wrap gap-2 mt-2">
              {DEMO.map(([label, mail]) => (
                <button type="button" key={mail} onClick={() => { setEmail(mail); setPassword("Password@123"); }}
                  className="px-3 py-1.5 rounded-full border border-slate-200 hover:border-primary hover:text-primary transition">{label}</button>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
