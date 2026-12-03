import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { card, Err } from "../ui";
import PriorityTasks from "../PriorityTasks";

const Stat = ({ label, value }) => (
  <div className={card}><p className="text-sm text-slate-500">{label}</p><p className="text-3xl font-semibold mt-1">{value ?? 0}</p></div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api(`/dashboards/${user.role.toLowerCase()}`).then(setD).catch((e) => setErr(e.message));
  }, [user.role]);

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-1">Welcome, {user.name}</h2>
      <p className="text-slate-500 mb-6 capitalize">{user.role.toLowerCase()} dashboard</p>
      <Err text={err} />
      {d && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {d.users !== undefined && <Stat label="Users" value={d.users} />}
          {d.activeUsers !== undefined && <Stat label="Active users" value={d.activeUsers} />}
          {d.teamSize !== undefined && <Stat label="Team members" value={d.teamSize} />}
          <Stat label="To do" value={d.tasksByStatus.TODO} />
          <Stat label="In progress" value={d.tasksByStatus.IN_PROGRESS} />
          <Stat label="Done" value={d.tasksByStatus.DONE} />
        </div>
      )}
      <PriorityTasks />
    </div>
  );
}
