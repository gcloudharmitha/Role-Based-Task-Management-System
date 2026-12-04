import { Avatar, useToast } from "../ui";
import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { Badge, btn, card, Err, input, ROLE_COLORS } from "../ui";

const ROLES = ["ADMIN", "MANAGER", "EMPLOYEE"];
const EMPTY = { name: "", email: "", password: "", role: "EMPLOYEE", managerId: "" };

export default function Users() {
  const toast = useToast();
  const { user: me } = useAuth();
  const [all, setAll] = useState([]);
  const [f, setF] = useState({ q: "", role: "" });
  const [form, setForm] = useState(EMPTY);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try { setAll((await api("/users")).users); } catch (e) { setErr(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const managers = all.filter((u) => u.role === "MANAGER" && u.isActive);
  const shown = all.filter((u) => (!f.role || u.role === f.role) && (!f.q || `${u.name} ${u.email}`.toLowerCase().includes(f.q.toLowerCase())));
  const nameOf = (id) => all.find((u) => u.id === id)?.name ?? "—";

  const run = async (fn) => { try { await fn(); toast("Saved"); await load(); } catch (e) { toast(e.message, "error"); } };
  const create = (e) => {
    e.preventDefault();
    run(async () => {
      await api("/users", { method: "POST", body: {
        name: form.name, email: form.email, password: form.password, role: form.role,
        ...(form.role === "EMPLOYEE" && { managerId: Number(form.managerId) }),
      } });
      setForm(EMPTY);
    });
  };
  const setRole = (u, role, managerId) =>
    run(() => api(`/users/${u.id}/role`, { method: "PATCH", body: { role, ...(role === "EMPLOYEE" && { managerId: Number(managerId) }) } }));
  const toggle = (u) => run(() => api(`/users/${u.id}/status`, { method: "PATCH", body: { isActive: !u.isActive } }));

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Users</h2>
      <Err text={err} />

      <form onSubmit={create} className={`${card} mb-6 flex flex-wrap gap-3 items-end`}>
        <input className={input} placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className={input} type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input className={input} type="password" placeholder="Password (min 8)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <select className={input} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
        {form.role === "EMPLOYEE" && (
          <select className={input} value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })} required>
            <option value="">Select manager</option>
            {managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        )}
        <button className={btn}>Add user</button>
      </form>

      <div className="flex gap-3 mb-4">
        <input className={input} placeholder="Search name or email…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <select className={input} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
          <option value="">All roles</option>
          {ROLES.map((r) => <option key={r}>{r}</option>)}
        </select>
      </div>

      <div className={`${card} p-0 overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500 border-b">
            <tr><th className="p-3">Name</th><th>Email</th><th>Role</th><th>Manager</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {shown.map((u) => {
              const self = u.id === me.id;
              return (
                <tr key={u.id} className="border-b last:border-0">
                  <td className="p-3 font-medium"><span className="inline-flex items-center gap-2"><Avatar name={u.name} />{u.name}</span>{self && <span className="text-slate-400"> (you)</span>}</td>
                  <td>{u.email}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <Badge text={u.role} colors={ROLE_COLORS} />
                      <select className={`${input} py-1`} value={u.role} disabled={self}
                        onChange={(e) => setRole(u, e.target.value, u.managerId ?? managers.find((m) => m.id !== u.id)?.id)}>
                        {ROLES.map((r) => <option key={r}>{r}</option>)}
                      </select>
                    </div>
                  </td>
                  <td>
                    {u.role === "EMPLOYEE" ? (
                      <select className={`${input} py-1`} value={u.managerId ?? ""} onChange={(e) => setRole(u, "EMPLOYEE", e.target.value)}>
                        {managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    ) : nameOf(u.managerId)}
                  </td>
                  <td>{u.isActive ? <span className="text-green-700">Active</span> : <span className="text-red-600">Inactive</span>}</td>
                  <td className="pr-3 text-right">
                    <button disabled={self} onClick={() => toggle(u)} className="text-primary hover:underline disabled:opacity-40 disabled:no-underline">
                      {u.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
