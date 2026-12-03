export const ROLE_COLORS = { ADMIN: "bg-purple-100 text-purple-700", MANAGER: "bg-blue-100 text-blue-700", EMPLOYEE: "bg-teal-100 text-teal-700" };
export const STATUS_COLORS = { TODO: "bg-slate-200 text-slate-700", IN_PROGRESS: "bg-blue-100 text-blue-700", DONE: "bg-green-100 text-green-700" };
export const PRIORITY_COLORS = { LOW: "bg-green-100 text-green-700", MEDIUM: "bg-yellow-100 text-yellow-700", HIGH: "bg-orange-100 text-orange-700", URGENT: "bg-red-100 text-red-700" };
// Keep in sync with the server's allowed status moves.
export const NEXT = { TODO: ["IN_PROGRESS"], IN_PROGRESS: ["TODO", "DONE"], DONE: ["IN_PROGRESS"] };

export const Badge = ({ text, colors }) => (
  <span className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${colors[text]}`}>{text.replace("_", " ")}</span>
);
export const input = "border border-slate-300 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary";
export const btn = "bg-primary text-white rounded-md px-3 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50";
export const card = "bg-white rounded-lg shadow-sm border border-slate-200 p-4";
export const Err = ({ text }) => (text ? <p className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{text}</p> : null);
