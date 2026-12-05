import { BrowserRouter, Routes, Route, Navigate, NavLink, Outlet } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { Avatar, Badge, Icon, ROLE_COLORS, ThemeToggle, ToastProvider } from "./ui";
import Bell from "./Bell";
import Board from "./pages/Board";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import TaskDetail from "./pages/TaskDetail";
import Users from "./pages/Users";

function Layout() {
  const { user, loading, logout } = useAuth();
  if (loading) return <p className="p-8">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  const links = [["/", "Dashboard", "dashboard"], ["/tasks", "Tasks", "tasks"], ["/board", "Board", "board"], ...(user.role === "ADMIN" ? [["/users", "Users", "users"]] : [])];
  return (
    <div className="flex min-h-screen">
      <aside className="w-16 md:w-60 bg-sidebar text-slate-300 flex flex-col p-3 md:p-4 gap-1 sticky top-0 h-screen">
        <div className="flex items-center gap-2 mb-8 px-1">
          <span className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center font-bold">R</span>
          <h1 className="hidden md:block text-white font-bold text-lg">RBTMS</h1>
        </div>
        {links.map(([to, label, icon]) => (
          <NavLink key={to} to={to} end={to === "/"}
            className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${isActive ? "bg-primary text-white shadow" : "hover:bg-slate-800 hover:text-white"}`}>
            <Icon name={icon} /><span className="hidden md:inline">{label}</span>
          </NavLink>
        ))}
        <div className="mt-auto border-t border-slate-800 pt-4">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} />
            <div className="hidden md:block min-w-0"><p className="text-white text-sm truncate">{user.name}</p><Badge text={user.role} colors={ROLE_COLORS} /></div>
          </div>
          <button onClick={logout} className="mt-3 flex items-center gap-2 text-slate-400 hover:text-white text-sm px-1">
            <Icon name="logout" className="w-4 h-4" /><span className="hidden md:inline">Log out</span>
          </button>
        </div>
      </aside>
      <main className="flex-1 min-w-0 p-4 md:p-8"><div className="max-w-6xl mx-auto"><div className="flex justify-end items-center gap-2 mb-4"><ThemeToggle /><Bell /></div><div className="pop"><Outlet /></div></div></main>
    </div>
  );
}

// UI-level guard only; the API enforces the same rule with a 403.
function Guard({ roles, children }) {
  const { user } = useAuth();
  if (roles.includes(user.role)) return children;
  return (
    <div className="text-center mt-24">
      <h2 className="text-2xl font-semibold">403 – Access denied</h2>
      <p className="text-slate-500 mt-2">Your role does not have access to this page.</p>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="tasks/:id" element={<TaskDetail />} />
            <Route path="board" element={<Board />} />
            <Route path="users" element={<Guard roles={["ADMIN"]}><Users /></Guard>} />
            <Route path="*" element={<p className="mt-24 text-center text-slate-500">Page not found</p>} />
          </Route>
        </Routes>
      </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
