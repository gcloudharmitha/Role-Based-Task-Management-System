import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { card, Empty, Err, Icon, Skeleton } from "../ui";

const Stat = ({ label, value, icon, tone }) => (
  <div className={`${card} flex items-center gap-4 hover:shadow-md transition`}>
    <span className={`w-12 h-12 rounded-xl flex items-center justify-center ${tone}`}><Icon name={icon} className="w-6 h-6" /></span>
    <div><p className="text-sm text-slate-500">{label}</p><p className="text-3xl font-semibold leading-tight">{value ?? 0}</p></div>
  </div>
);
const SEG = [["TODO", "To do", "bg-slate-400"], ["IN_PROGRESS", "In progress", "bg-blue-500"], ["DONE", "Done", "bg-green-500"]];

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api(`/dashboards/${user.role.toLowerCase()}`).then(setD).catch((e) => setErr(e.message)); }, [user.role]);
  const c = d?.tasksByStatus || {};
  const total = (c.TODO || 0) + (c.IN_PROGRESS || 0) + (c.DONE || 0);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-primary to-violet-500 text-white p-6 md:p-8 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="text-indigo-100 text-sm">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h2 className="text-2xl md:text-3xl font-bold mt-1">Welcome back, {user.name.split(" ")[0]}</h2>
          <p className="text-indigo-100 mt-1 capitalize">{user.role.toLowerCase()} dashboard</p>
        </div>
        <Link to="/tasks" className="bg-white/15 hover:bg-white/25 transition rounded-lg px-4 py-2 text-sm font-medium">View tasks →</Link>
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
          <div className={card}>
            <h3 className="font-semibold mb-4">Task progress</h3>
            {total === 0 ? <Empty title="No tasks yet" hint="Tasks will show up here once they exist." /> : (
              <>
                <div className="flex h-3 rounded-full overflow-hidden bg-slate-100">
                  {SEG.map(([k, , color]) => <div key={k} className={`${color} transition-all`} style={{ width: `${((c[k] || 0) / total) * 100}%` }} />)}
                </div>
                <div className="flex gap-6 mt-3 text-sm text-slate-600">
                  {SEG.map(([k, label, color]) => <span key={k} className="flex items-center gap-2"><i className={`w-2.5 h-2.5 rounded-full ${color}`} />{label}: {c[k] || 0}</span>)}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
