import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "./api";
import { Icon } from "./ui";

// Turns the tasks a user can see into "needs attention" items.
export function attention(tasks) {
  const today = new Date(new Date().toDateString());
  const soon = new Date(today.getTime() + 2 * 864e5);
  const items = [];
  tasks.forEach((t) => {
    if (t.status === "DONE") return;
    if (t.needsReassignment) items.push({ id: t.id, tone: "text-orange-500", text: `"${t.title}" needs reassignment` });
    if (t.dueDate) {
      const d = new Date(t.dueDate);
      if (d < today) items.push({ id: t.id, tone: "text-red-500", text: `"${t.title}" is overdue` });
      else if (d <= soon) items.push({ id: t.id, tone: "text-amber-500", text: `"${t.title}" is due soon` });
    }
  });
  return items;
}

export default function Bell() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const load = () => api("/tasks").then((d) => setItems(attention(d.tasks))).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} title="Notifications" className="relative w-9 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition">
        <Icon name="bell" className="w-4 h-4" />
        {items.length > 0 && <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">{items.length}</span>}
      </button>
      {open && (
        <div className="pop absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-30 p-2 max-h-96 overflow-auto">
          <p className="px-3 py-2 text-sm font-semibold">Notifications</p>
          {items.length === 0 && <p className="px-3 pb-3 text-sm text-slate-500">You're all caught up.</p>}
          {items.map((n, i) => (
            <Link key={i} to={`/tasks/${n.id}`} onClick={() => setOpen(false)} className="flex items-start gap-2 px-3 py-2 rounded-lg text-sm hover:bg-slate-50">
              <Icon name="alert" className={`w-4 h-4 mt-0.5 shrink-0 ${n.tone}`} />{n.text}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
