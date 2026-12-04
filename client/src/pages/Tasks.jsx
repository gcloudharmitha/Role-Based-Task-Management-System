import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { Avatar, Badge, btn, btn2, card, Empty, Icon, input, Modal, NEXT, PRIORITY_COLORS, Skeleton, STATUS_COLORS, useToast } from "../ui";

const EMPTY = { title: "", priority: "MEDIUM", dueDate: "", assigneeId: "" };
const TABS = [["", "All"], ["TODO", "To do"], ["IN_PROGRESS", "In progress"], ["DONE", "Done"]];

function Due({ date, status }) {
  if (!date) return <span className="text-slate-400">—</span>;
  const d = new Date(date);
  const late = status !== "DONE" && d < new Date(new Date().toDateString());
  return <span className={late ? "text-red-600 font-medium" : "text-slate-600"}>{d.toLocaleDateString()}{late && " · overdue"}</span>;
}

export default function Tasks() {
  const { user } = useAuth();
  const toast = useToast();
  const isMgr = user.role === "MANAGER";
  const [tasks, setTasks] = useState(null);
  const [team, setTeam] = useState([]);
  const [f, setF] = useState({ q: "", status: "", priority: "" });
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    try { setTasks((await api(`/tasks?${qs}`)).tasks); } catch (e) { toast(e.message, "error"); setTasks([]); }
  }, [f, toast]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (isMgr) api("/users/team").then((d) => setTeam(d.users)); }, [isMgr]);

  const run = async (fn, msg) => { try { await fn(); toast(msg); await load(); return true; } catch (e) { toast(e.message, "error"); return false; } };
  const create = async (e) => {
    e.preventDefault();
    const ok = await run(() => api("/tasks", { method: "POST", body: {
      title: form.title, priority: form.priority,
      ...(form.dueDate && { dueDate: form.dueDate }),
      ...(form.assigneeId && { assigneeId: Number(form.assigneeId) }),
    } }), "Task created");
    if (ok) { setForm(EMPTY); setOpen(false); }
  };
  const setStatus = (t, status) => run(() => api(`/tasks/${t.id}/status`, { method: "PATCH", body: { status } }), "Status updated");
  const remove = (t) => window.confirm(`Delete "${t.title}"?`) && run(() => api(`/tasks/${t.id}`, { method: "DELETE" }), "Task deleted");
  const canDelete = (t) => user.role === "ADMIN" || (isMgr && t.createdBy.id === user.id);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h2 className="text-2xl font-semibold">Tasks</h2><p className="text-slate-500 text-sm">{tasks ? `${tasks.length} task${tasks.length === 1 ? "" : "s"}` : "Loading…"}</p></div>
        {isMgr && <button className={btn} onClick={() => setOpen(true)}><Icon name="plus" className="w-4 h-4" /> New task</button>}
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex bg-slate-100 rounded-lg p-1">
          {TABS.map(([v, label]) => (
            <button key={v} onClick={() => setF({ ...f, status: v })}
              className={`px-3 py-1.5 rounded-md text-sm transition ${f.status === v ? "bg-white shadow-sm font-medium text-primary" : "text-slate-600 hover:text-slate-900"}`}>{label}</button>
          ))}
        </div>
        <div className="relative">
          <Icon name="search" className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input className={`${input} pl-9`} placeholder="Search title…" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        </div>
        <select className={input} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>
          <option value="">All priorities</option>
          {["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>

      <div className={`${card} p-0 overflow-x-auto`}>
        {tasks === null ? <div className="p-4"><Skeleton /></div> : tasks.length === 0 ? <Empty title="No tasks found" hint="Try changing the filters or search." /> : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate-500 bg-slate-50 border-b">
              <tr><th className="p-3">Title</th><th>Assignee</th><th>Priority</th><th>Status</th><th>Due</th><th></th></tr>
            </thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id} className="border-b last:border-0 hover:bg-indigo-50/40 transition">
                  <td className="p-3">
                    <Link to={`/tasks/${t.id}`} className="text-slate-900 font-medium hover:text-primary">{t.title}</Link>
                    {t.needsReassignment && <span className="ml-2 text-xs rounded-full bg-orange-100 text-orange-700 px-2 py-0.5">needs reassignment</span>}
                  </td>
                  <td>{t.assignee ? <span className="inline-flex items-center gap-2"><Avatar name={t.assignee.name} size="w-6 h-6" />{t.assignee.name}</span> : <span className="text-slate-400">Unassigned</span>}</td>
                  <td><Badge text={t.priority} colors={PRIORITY_COLORS} /></td>
                  <td>
                    {user.role === "EMPLOYEE" ? (
                      <select className={`${input} py-1`} value={t.status} onChange={(e) => setStatus(t, e.target.value)}>
                        {[t.status, ...NEXT[t.status]].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                      </select>
                    ) : <Badge text={t.status} colors={STATUS_COLORS} />}
                  </td>
                  <td><Due date={t.dueDate} status={t.status} /></td>
                  <td className="pr-3 text-right">{canDelete(t) && <button onClick={() => remove(t)} className="text-slate-400 hover:text-red-600 transition">Delete</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={open} title="Create a task" onClose={() => setOpen(false)}>
        <form onSubmit={create} className="space-y-3">
          <input className={`${input} w-full`} placeholder="Task title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required autoFocus />
          <div className="grid grid-cols-2 gap-3">
            <select className={input} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              {["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => <option key={p}>{p}</option>)}
            </select>
            <input className={input} type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          <select className={`${input} w-full`} value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}>
            <option value="">Unassigned</option>
            {team.map((m) => <option key={m.id} value={m.id}>{m.name}{m.isActive ? "" : " (inactive)"}</option>)}
          </select>
          <div className="flex justify-end gap-2 pt-2"><button type="button" className={btn2} onClick={() => setOpen(false)}>Cancel</button><button className={btn}>Create task</button></div>
        </form>
      </Modal>
    </div>
  );
}
