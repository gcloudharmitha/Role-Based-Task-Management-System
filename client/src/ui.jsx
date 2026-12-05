import { createContext, useCallback, useContext, useState } from "react";

export const ROLE_COLORS = { ADMIN: "bg-purple-100 text-purple-700", MANAGER: "bg-blue-100 text-blue-700", EMPLOYEE: "bg-teal-100 text-teal-700" };
export const STATUS_COLORS = { TODO: "bg-slate-200 text-slate-700", IN_PROGRESS: "bg-blue-100 text-blue-700", DONE: "bg-green-100 text-green-700" };
export const PRIORITY_COLORS = { LOW: "bg-green-100 text-green-700", MEDIUM: "bg-yellow-100 text-yellow-700", HIGH: "bg-orange-100 text-orange-700", URGENT: "bg-red-100 text-red-700" };
// Keep in sync with the server's allowed status moves.
export const NEXT = { TODO: ["IN_PROGRESS"], IN_PROGRESS: ["TODO", "DONE"], DONE: ["IN_PROGRESS"] };

export const Badge = ({ text, colors }) => (
  <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ring-1 ring-inset ring-black/5 ${colors[text]}`}>{text.replace("_", " ")}</span>
);
export const input = "border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition";
export const btn = "inline-flex items-center justify-center gap-1.5 bg-primary text-white rounded-lg px-4 py-2 text-sm font-medium shadow-sm hover:bg-indigo-700 active:scale-95 transition disabled:opacity-50";
export const btn2 = "inline-flex items-center justify-center gap-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-50 active:scale-95 transition";
export const card = "bg-white rounded-xl shadow-sm border border-slate-200/70 p-5";
export const Err = ({ text }) => (text ? <p className="mb-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{text}</p> : null);

const ICONS = {
  dashboard: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  tasks: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
  users: "M16 8a4 4 0 11-8 0 4 4 0 018 0zM4 20c0-3 3.5-5 8-5s8 2 8 5",
  logout: "M15 12H4m0 0l3-3m-3 3l3 3M10 5h8a2 2 0 012 2v10a2 2 0 01-2 2h-8",
  clock: "M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  bolt: "M13 10V3L4 14h7v7l9-11h-7z",
  check: "M5 13l4 4L19 7",
  plus: "M12 5v14M5 12h14",
  x: "M6 6l12 12M18 6L6 18",
  search: "M21 21l-4.3-4.3M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
  alert: "M12 8v5m0 3h.01M12 3l10 18H2z",
  moon: "M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z",
  sun: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  bell: "M18 8a6 6 0 10-12 0c0 7-3 8-3 8h18s-3-1-3-8zM13.7 21a2 2 0 01-3.4 0",
  board: "M4 4h5v16H4zM10 4h5v10h-5zM16 4h4v13h-4z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
};
export const Icon = ({ name, className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><path d={ICONS[name]} /></svg>
);

const PALETTE = ["bg-indigo-500", "bg-violet-500", "bg-sky-500", "bg-teal-500", "bg-rose-500", "bg-amber-500"];
export const Avatar = ({ name = "?", size = "w-8 h-8" }) => (
  <span className={`${size} shrink-0 inline-flex items-center justify-center rounded-full text-white text-xs font-semibold ${PALETTE[name.charCodeAt(0) % PALETTE.length]}`}>
    {name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
  </span>
);
export const Skeleton = ({ rows = 4 }) => (
  <div className="space-y-3 animate-pulse">{Array.from({ length: rows }).map((_, i) => <div key={i} className="h-10 rounded-lg bg-slate-200/70" />)}</div>
);
export const Empty = ({ icon = "tasks", title, hint }) => (
  <div className="text-center py-12 text-slate-400">
    <Icon name={icon} className="w-10 h-10 mx-auto mb-3" />
    <p className="font-medium text-slate-600">{title}</p>
    {hint && <p className="text-sm mt-1">{hint}</p>}
  </div>
);

export function Modal({ open, title, onClose, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="pop bg-white rounded-2xl shadow-xl w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700"><Icon name="x" className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((msg, type = "success") => {
    const id = Math.random();
    setItems((l) => [...l, { id, msg, type }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {items.map((t) => (
          <div key={t.id} className={`pop flex items-center gap-2 rounded-lg px-4 py-3 text-sm text-white shadow-lg ${t.type === "error" ? "bg-red-600" : "bg-emerald-600"}`}>
            <Icon name={t.type === "error" ? "alert" : "check"} className="w-4 h-4" />{t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function ThemeToggle() {
  const [dark, setDark] = useState(document.documentElement.classList.contains("dark"));
  const flip = () => {
    const v = !dark;
    document.documentElement.classList.toggle("dark", v);
    localStorage.setItem("rbtms_theme", v ? "dark" : "light");
    setDark(v);
  };
  return (
    <button onClick={flip} title="Toggle dark mode" className="w-9 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-50 transition">
      <Icon name={dark ? "sun" : "moon"} className="w-4 h-4" />
    </button>
  );
}

// data: [{ label, value, color (hex) }]
export function Donut({ data, size = 140 }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = 52, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} className="-rotate-90 shrink-0">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#e2e8f0" strokeWidth="16" />
      {data.map((d) => {
        const len = (d.value / total) * c;
        const el = <circle key={d.label} cx="70" cy="70" r={r} fill="none" stroke={d.color} strokeWidth="16" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} className="transition-all duration-700" />;
        off += len;
        return el;
      })}
    </svg>
  );
}

// rows: [{ label, value, color (tailwind bg class) }]
export const Bars = ({ rows }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="flex justify-between text-sm mb-1"><span>{r.label}</span><span className="text-slate-500">{r.value}</span></div>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full rounded-full ${r.color} transition-all duration-700`} style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
};
