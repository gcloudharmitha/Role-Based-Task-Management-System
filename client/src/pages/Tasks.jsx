import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { Badge, btn, card, Err, input, NEXT, PRIORITY_COLORS, STATUS_COLORS } from "../ui";

const EMPTY = { title: "", priority: "MEDIUM", dueDate: "", assigneeId: "" };

export default function Tasks() {
  const { user } = useAuth();
  const isMgr = user.role === "MANAGER";
  const [tasks, setTasks] = useState([]);
  const [team, setTeam] = useState([]);
  const [f, setF] = useState({ q: "", status: "", priority: "" });
  const [form, setForm] = useState(EMPTY);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    try { setTasks((await api(`/tasks?${qs}`)).tasks); } catch (e) { setErr(e.message); }
  }, [f]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (isMgr) api("/users/team").then((d) => setTeam(d.users)); }, [isMgr]);

  const run = async (fn) => { setErr(""); try { await fn(); await load(); } catch (e) { setErr(e.message); } };
  const create = (e) => {
    e.preventDefault();
    run(async () => {
      await api("/tasks", { method: "POST", body: {
        title: form.title, priority: form.priority,
        ...(form.dueDate && { dueDate: form.dueDate }),
        ...(form.assigneeId && { assigneeId: Number(form.assigneeId) }),
      } });
      setForm(EMPTY);
    });
  };
  const setStatus = (t, status) => run(() => api(`/tasks/${t.id}/status`, { method: "PATCH", body: { status } }));
  const remove = (t) => window.confirm(`Delete "${t.title}"?`) && run(() => api(`/tasks/${t.id}`, { method: "DELETE" }));
  const canDelete = (t) => user.role === "ADMIN" || (isMgr && t.createdBy.id === user.id);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Tasks</h2>
      <Err text={err} />

      {isMgr && (
        <form onSubmit={create} className={`${card} mb-6 flex flex-wrap gap-3 items-end`}>
          <input className={`${input} flex-1 min-w-48`} placeholder="New task title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <select className={input} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            {["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => <option key={p}>{p}</option>)}
          </select>
          <input className={input} type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          <select className={input} value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}>
            <option value="">Unassigned</option>
            {team.map((m) => <option key={m.id} value={m.id}>{m.name}{m.isActive ? "" : " (inactive)"}</option>)}
          </select>
          <button className={btn}>Create task</button>
        </form>
      )}

      <div className="flex flex-wrap gap-3 mb-4">
        <input className={input} placeholder="Search title…" value={f.q} onChange={set("q")} />
        <select className={input} value={f.status} onChange={set("status")}>
          <option value="">All statuses</option>
          {Object.keys(NEXT).map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <select className={input} value={f.priority} onChange={set("priority")}>
          <option value="">All priorities</option>
          {["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>

      <div className={`${card} p-0 overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500 border-b">
            <tr><th className="p-3">Title</th><th>Assignee</th><th>Priority</th><th>Status</th><th>Due</th><th></th></tr>
          </thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id} className="border-b last:border-0">
                <td className="p-3">
                  <Link to={`/tasks/${t.id}`} className="text-primary font-medium hover:underline">{t.title}</Link>
                  {t.needsReassignment && <span className="ml-2 text-xs text-orange-600">needs reassignment</span>}
                </td>
                <td>{t.assignee ? t.assignee.name : "—"}</td>
                <td><Badge text={t.priority} colors={PRIORITY_COLORS} /></td>
                <td>
                  {user.role === "EMPLOYEE" ? (
                    <select className={`${input} py-1`} value={t.status} onChange={(e) => setStatus(t, e.target.value)}>
                      {[t.status, ...NEXT[t.status]].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                    </select>
                  ) : <Badge text={t.status} colors={STATUS_COLORS} />}
                </td>
                <td>{t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "—"}</td>
                <td className="pr-3 text-right">{canDelete(t) && <button onClick={() => remove(t)} className="text-red-600 hover:underline">Delete</button>}</td>
              </tr>
            ))}
            {!tasks.length && <tr><td colSpan="6" className="p-6 text-center text-slate-400">No tasks found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
