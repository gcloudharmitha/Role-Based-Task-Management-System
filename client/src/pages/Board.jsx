import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { Avatar, Badge, Empty, NEXT, PRIORITY_COLORS, Skeleton, useToast } from "../ui";

const COLS = [["TODO", "To do", "bg-slate-400"], ["IN_PROGRESS", "In progress", "bg-blue-500"], ["DONE", "Done", "bg-green-500"]];
const label = (s) => s.replace("_", " ").toLowerCase();

export default function Board() {
  const { user } = useAuth();
  const toast = useToast();
  const [tasks, setTasks] = useState(null);
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const canMove = user.role === "EMPLOYEE"; // the API only lets employees change status

  const load = useCallback(() => api("/tasks").then((d) => setTasks(d.tasks)).catch((e) => { toast(e.message, "error"); setTasks([]); }), [toast]);
  useEffect(() => { load(); }, [load]);

  const drop = async (status) => {
    const t = drag;
    setDrag(null); setOver(null);
    if (!t || t.status === status) return;
    if (!NEXT[t.status].includes(status)) return toast(`A task cannot move from ${label(t.status)} to ${label(status)}`, "error");
    setTasks((ts) => ts.map((x) => (x.id === t.id ? { ...x, status } : x))); // optimistic update
    try { await api(`/tasks/${t.id}/status`, { method: "PATCH", body: { status } }); toast(`Moved to ${label(status)}`); }
    catch (e) { toast(e.message, "error"); load(); }
  };

  return (
    <div>
      <h2 className="text-2xl font-semibold">Board</h2>
      <p className="text-slate-500 text-sm mb-6">{canMove ? "Drag a card to another column to update its status." : "Read-only view. Only employees can change a task's status."}</p>
      {tasks === null ? <Skeleton rows={3} /> : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COLS.map(([key, title, dot]) => {
            const list = tasks.filter((t) => t.status === key);
            const ok = drag && NEXT[drag.status].includes(key);
            return (
              <div key={key}
                onDragOver={(e) => { if (canMove && drag) { e.preventDefault(); setOver(key); } }}
                onDragLeave={() => setOver(null)}
                onDrop={() => drop(key)}
                className={`rounded-xl bg-slate-100 p-3 min-h-64 transition ${over === key ? (ok ? "ring-2 ring-primary bg-indigo-50" : "ring-2 ring-red-400") : ""}`}>
                <div className="flex items-center gap-2 mb-3 px-1 font-medium text-sm"><i className={`w-2.5 h-2.5 rounded-full ${dot}`} />{title}<span className="ml-auto text-slate-400">{list.length}</span></div>
                <div className="space-y-3">
                  {list.map((t) => (
                    <div key={t.id} draggable={canMove} onDragStart={() => setDrag(t)} onDragEnd={() => { setDrag(null); setOver(null); }}
                      className={`bg-white rounded-lg border border-slate-200 p-3 shadow-sm hover:shadow-md transition ${canMove ? "cursor-grab active:cursor-grabbing" : ""} ${drag?.id === t.id ? "opacity-40" : ""}`}>
                      <Link to={`/tasks/${t.id}`} className="font-medium text-sm hover:text-primary">{t.title}</Link>
                      <div className="flex items-center justify-between mt-3">
                        <Badge text={t.priority} colors={PRIORITY_COLORS} />
                        <span className="flex items-center gap-2 text-xs text-slate-500">
                          {t.dueDate && new Date(t.dueDate).toLocaleDateString()}
                          {t.assignee && <Avatar name={t.assignee.name} size="w-6 h-6" />}
                        </span>
                      </div>
                    </div>
                  ))}
                  {!list.length && <Empty icon="board" title="Nothing here" />}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
