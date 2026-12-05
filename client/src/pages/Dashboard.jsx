import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
<<<<<<< HEAD
import { attention } from "../Bell";
import { Bars, card, Donut, Empty, Err, Icon, Skeleton } from "../ui";
=======
import { card, Err } from "../ui";
import PriorityTasks from "../PriorityTasks";
>>>>>>> origin/feature/task-priority-filter

const Stat = ({ label, value, icon, tone }) => (
  <div className={`${card} flex items-center gap-4 hover:shadow-md transition`}>
    <span className={`w-12 h-12 rounded-xl flex items-center justify-center ${tone}`}><Icon name={icon} className="w-6 h-6" /></span>
    <div><p className="text-sm text-slate-500">{label}</p><p className="text-3xl font-semibold leading-tight">{value ?? 0}</p></div>
  </div>
);
const SEG = [["TODO", "To do", "#94a3b8"], ["IN_PROGRESS", "In progress", "#3b82f6"], ["DONE", "Done", "#22c55e"]];
const PRI = [["LOW", "bg-green-500"], ["MEDIUM", "bg-yellow-400"], ["HIGH", "bg-orange-500"], ["URGENT", "bg-red-500"]];

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [logs, setLogs] = useState([]);
  const [err, setErr] = useState("");
  useEffect(() => {
    const calls = [api(`/dashboards/${user.role.toLowerCase()}`), api("/tasks")];
    if (user.role === "ADMIN") calls.push(api("/audit-logs"));
    Promise.all(calls).then(([dash, t, a]) => { setD(dash); setTasks(t.tasks); setLogs(a?.logs || []); }).catch((e) => setErr(e.message));
  }, [user.role]);

  const c = d?.tasksByStatus || {};
  const total = (c.TODO || 0) + (c.IN_PROGRESS || 0) + (c.DONE || 0);
  const byPriority = PRI.map(([k, color]) => ({ label: k, color, value: tasks.filter((t) => t.priority === k).length }));
  const load = {};
  tasks.filter((t) => t.status !== "DONE" && t.assignee).forEach((t) => { load[t.assignee.name] = (load[t.assignee.name] || 0) + 1; });
  const workload = Object.entries(load).map(([label, value]) => ({ label, value, color: "bg-primary" })).sort((a, b) => b.value - a.value).slice(0, 6);
  const items = attention(tasks);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-primary to-violet-500 text-white p-6 md:p-8 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="text-indigo-100 text-sm">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h2 className="text-2xl md:text-3xl font-bold mt-1">Welcome back, {user.name.split(" ")[0]}</h2>
          <p className="text-indigo-100 mt-1 capitalize">{user.role.toLowerCase()} dashboard</p>
        </div>
        <div className="flex gap-2">
          <Link to="/board" className="bg-white/15 hover:bg-white/25 transition rounded-lg px-4 py-2 text-sm font-medium">Open board</Link>
          <Link to="/tasks" className="bg-white/15 hover:bg-white/25 transition rounded-lg px-4 py-2 text-sm font-medium">View tasks →</Link>
        </div>
      </div>
      <Err text={err} />
      {!d && !err && <Skeleton rows={3} />}
      {d && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {d.users !== undefined && <Stat label="Users" value={d.users} icon="users" tone="bg-purple-100 text-purple-600" />}
            {d.activeUsers !== undefined && <Stat label="Active users" value={d.activeUsers} icon="check" tone="bg-emerald-100 text-emerald-600" />}
            {d.teamSize !== undefined && <Stat label="Team members" value={d.teamSize} icon="users" tone="bg-blue-100 text-blue-600" />}
            <Stat label="To do" value={c.TODO} icon="clock" tone="bg-slate-100 text-slate-600" />
            <Stat label="In progress" value={c.IN_PROGRESS} icon="bolt" tone="bg-blue-100 text-blue-600" />
            <Stat label="Done" value={c.DONE} icon="check" tone="bg-green-100 text-green-600" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={card}>
              <h3 className="font-semibold mb-4">Tasks by status</h3>
              {total === 0 ? <Empty title="No tasks yet" /> : (
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <Donut data={SEG.map(([k, label, color]) => ({ label, color, value: c[k] || 0 }))} />
                    <span className="absolute inset-0 flex flex-col items-center justify-center"><b className="text-2xl">{total}</b><i className="text-xs text-slate-500 not-italic">tasks</i></span>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {SEG.map(([k, label, color]) => <li key={k} className="flex items-center gap-2"><i className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />{label}: <b>{c[k] || 0}</b></li>)}
                  </ul>
                </div>
              )}
            </div>
            <div className={card}>
              <h3 className="font-semibold mb-4">Tasks by priority</h3>
              {tasks.length === 0 ? <Empty title="No tasks yet" /> : <Bars rows={byPriority} />}
            </div>
            {user.role !== "EMPLOYEE" && (
              <div className={card}>
                <h3 className="font-semibold mb-4">Open workload by person</h3>
                {workload.length === 0 ? <Empty title="No open assigned tasks" /> : <Bars rows={workload} />}
              </div>
            )}
            <div className={card}>
              <h3 className="font-semibold mb-4">{user.role === "ADMIN" ? "Recent activity" : "Needs attention"}</h3>
              {user.role === "ADMIN" ? (
                logs.length === 0 ? <Empty icon="clock" title="No activity yet" /> : (
                  <ul className="space-y-3 text-sm max-h-72 overflow-auto">
                    {logs.slice(0, 8).map((l) => (
                      <li key={l.id} className="flex items-start gap-3">
                        <span className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                        <div><p><b>{l.actor?.name ?? "System"}</b> · {l.action.toLowerCase().replaceAll("_", " ")}</p><p className="text-xs text-slate-400">{new Date(l.createdAt).toLocaleString()}</p></div>
                      </li>
                    ))}
                  </ul>
                )
              ) : items.length === 0 ? <Empty icon="check" title="You're all caught up" /> : (
                <ul className="space-y-2 text-sm">
                  {items.slice(0, 8).map((n, i) => <li key={i}><Link to={`/tasks/${n.id}`} className="flex items-center gap-2 hover:text-primary"><Icon name="alert" className={`w-4 h-4 ${n.tone}`} />{n.text}</Link></li>)}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
      <PriorityTasks />
    </div>
  );
}
