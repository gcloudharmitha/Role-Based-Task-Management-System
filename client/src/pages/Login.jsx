import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth";
import { btn, input, Err } from "../ui";

const DEMO = [["Admin", "admin@rbtms.test"], ["Manager", "maya@rbtms.test"], ["Employee", "esha@rbtms.test"], ["Inactive", "ivan@rbtms.test"]];

export default function Login() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    try { await login(email, password); } catch (ex) { setErr(ex.message); }
  };
  return (
    <div className="min-h-screen flex items-center justify-center">
      <form onSubmit={submit} className="bg-white rounded-lg shadow p-8 w-96 space-y-4">
        <h1 className="text-2xl font-bold text-primary">RBTMS</h1>
        <p className="text-slate-500 text-sm">Sign in to your account</p>
        <Err text={err} />
        <input className={`${input} w-full`} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className={`${input} w-full`} type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button className={`${btn} w-full`}>Sign in</button>
        <div className="text-xs text-slate-500 border-t pt-3">
          Demo accounts (password <code>Password@123</code>):
          <div className="flex flex-wrap gap-2 mt-2">
            {DEMO.map(([label, mail]) => (
              <button type="button" key={mail} onClick={() => { setEmail(mail); setPassword("Password@123"); }} className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200">{label}</button>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
