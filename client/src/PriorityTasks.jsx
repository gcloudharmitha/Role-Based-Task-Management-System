import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "./api";
import { Badge, card, Err, PRIORITY_COLORS, STATUS_COLORS } from "./ui";

// "" means no filter. URGENT already exists in the app, so it stays filterable.
const OPTIONS = [["", "All"], ["LOW", "Low"], ["MEDIUM", "Medium"], ["HIGH", "High"], ["URGENT", "Urgent"]];

// Read-only task list for the dashboard. The API decides which tasks the user may see.
export default function PriorityTasks() {
  const [priority, setPriority] = useState("");
  const [tasks, setTasks] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let stale = false; // ignore a slow reply for a filter that is no longer selected
    setTasks(null);
    setErr("");
    api(priority ? `/tasks?priority=${priority}` : "/tasks")
      .then((d) => !stale && setTasks(d.tasks))
      .catch((e) => !stale && setErr(e.message));
    return () => { stale = true; };
  }, [priority]);

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h3 className="text-lg font-semibold">Tasks by priority</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by priority">
          {OPTIONS.map(([value, label]) => (
            <button key={label} type="button" onClick={() => setPriority(value)} aria-pressed={priority === value}
              className={`rounded-md border px-3 py-1.5 text-sm ${priority === value ? "bg-primary border-primary text-white" : "bg-white border-slate-300 hover:bg-slate-100"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <Err text={err} />
      {!err && (
        <div className={`${card} p-0 overflow-x-auto`}>
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500 border-b">
              <tr><th className="p-3">Title</th><th>Assignee</th><th>Priority</th><th>Status</th><th>Due</th></tr>
            </thead>
            <tbody>
              {tasks?.map((t) => (
                <tr key={t.id} className="border-b last:border-0">
                  <td className="p-3"><Link to={`/tasks/${t.id}`} className="text-primary font-medium hover:underline">{t.title}</Link></td>
                  <td>{t.assignee ? t.assignee.name : "—"}</td>
                  <td><Badge text={t.priority} colors={PRIORITY_COLORS} /></td>
                  <td><Badge text={t.status} colors={STATUS_COLORS} /></td>
                  <td>{t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
              {!tasks?.length && <tr><td colSpan="5" className="p-6 text-center text-slate-400">{tasks ? "No tasks found" : "Loading…"}</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
