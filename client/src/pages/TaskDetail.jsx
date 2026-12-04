import { Avatar, useToast } from "../ui";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { Badge, btn, card, Err, input, PRIORITY_COLORS, STATUS_COLORS } from "../ui";

export default function TaskDetail() {
  const toast = useToast();
  const { id } = useParams();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [team, setTeam] = useState([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const [t, c] = await Promise.all([api(`/tasks/${id}`), api(`/tasks/${id}/comments`)]);
      setTask(t.task);
      setComments(c.comments);
    } catch (e) { setErr(e.message); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const isOwner = user.role === "MANAGER" && task && task.createdBy.id === user.id;
  useEffect(() => { if (isOwner) api("/users/team").then((d) => setTeam(d.users)); }, [isOwner]);

  const run = async (fn) => { try { await fn(); toast("Saved"); await load(); } catch (e) { toast(e.message, "error"); } };
  const addComment = (e) => {
    e.preventDefault();
    run(async () => { await api(`/tasks/${id}/comments`, { method: "POST", body: { body: text } }); setText(""); });
  };
  const reassign = (e) => run(() => api(`/tasks/${id}`, { method: "PATCH", body: { assigneeId: Number(e.target.value) } }));

  if (!task) return <div><Link to="/tasks" className="text-primary">← Back</Link><Err text={err || "Loading…"} /></div>;
  return (
    <div className="space-y-6">
      <Link to="/tasks" className="text-primary text-sm">← Back to tasks</Link>
      <Err text={err} />
      <div className={card}>
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-2xl font-semibold">{task.title}</h2>
          <div className="flex gap-2"><Badge text={task.priority} colors={PRIORITY_COLORS} /><Badge text={task.status} colors={STATUS_COLORS} /></div>
        </div>
        <p className="text-slate-600 mt-3">{task.description || "No description"}</p>
        <dl className="grid grid-cols-3 gap-4 mt-4 text-sm">
          <div><dt className="text-slate-500">Created by</dt><dd>{task.createdBy.name}</dd></div>
          <div><dt className="text-slate-500">Due</dt><dd>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "—"}</dd></div>
          <div>
            <dt className="text-slate-500">Assignee</dt>
            <dd>
              {isOwner ? (
                <select className={`${input} py-1`} value={task.assignee?.id ?? ""} onChange={reassign}>
                  <option value="" disabled>Choose…</option>
                  {team.map((m) => <option key={m.id} value={m.id}>{m.name}{m.isActive ? "" : " (inactive)"}</option>)}
                </select>
              ) : task.assignee ? task.assignee.name : "—"}
              {task.needsReassignment && <span className="block text-xs text-orange-600">Needs reassignment</span>}
            </dd>
          </div>
        </dl>
      </div>

      <div className={card}>
        <h3 className="font-semibold mb-3">Comments</h3>
        <ul className="space-y-3 mb-4">
          {comments.map((c) => (
            <li key={c.id} className="text-sm">
              <span className="font-medium">{c.user.name}</span>
              <span className="text-slate-400 ml-2">{new Date(c.createdAt).toLocaleString()}</span>
              <p className="text-slate-700">{c.body}</p>
            </li>
          ))}
          {!comments.length && <li className="text-sm text-slate-400">No comments yet</li>}
        </ul>
        <form onSubmit={addComment} className="flex gap-2">
          <input className={`${input} flex-1`} placeholder="Add a comment…" value={text} onChange={(e) => setText(e.target.value)} required />
          <button className={btn}>Post</button>
        </form>
      </div>
    </div>
  );
}
