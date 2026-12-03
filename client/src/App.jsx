import { BrowserRouter, Routes, Route, Navigate, NavLink, Outlet } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { Badge, ROLE_COLORS } from "./ui";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import TaskDetail from "./pages/TaskDetail";
import Users from "./pages/Users";

function Layout() {
  const { user, loading, logout } = useAuth();
  if (loading) return <p className="p-8">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  const links = [["/", "Dashboard"], ["/tasks", "Tasks"], ...(user.role === "ADMIN" ? [["/users", "Users"]] : [])];
  return (
    <div className="flex min-h-screen">
      <aside className="w-56 bg-sidebar text-slate-300 flex flex-col p-4 gap-1">
        <h1 className="text-white font-bold text-lg mb-6">RBTMS</h1>
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === "/"}
            className={({ isActive }) => `rounded-md px-3 py-2 text-sm ${isActive ? "bg-primary text-white" : "hover:bg-slate-800"}`}>
            {label}
          </NavLink>
        ))}
        <div className="mt-auto text-sm">
          <p className="text-white">{user.name}</p>
          <div className="my-2"><Badge text={user.role} colors={ROLE_COLORS} /></div>
          <button onClick={logout} className="text-slate-400 hover:text-white">Log out</button>
        </div>
      </aside>
      <main className="flex-1 p-8 max-w-6xl"><Outlet /></main>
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
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="tasks/:id" element={<TaskDetail />} />
            <Route path="users" element={<Guard roles={["ADMIN"]}><Users /></Guard>} />
            <Route path="*" element={<p className="mt-24 text-center text-slate-500">Page not found</p>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
