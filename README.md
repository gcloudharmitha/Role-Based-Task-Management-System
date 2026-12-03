# Role-Based Task Management System (RBTMS)

Admin / Manager / Employee task management. Permissions are enforced on the **backend** (every request
passes: rate limit, JWT auth, active-user check, role check, own/team check, input validation);
the React UI only hides what a role cannot use.

**Stack:** React (Vite) + Tailwind CSS, Node.js + Express, Prisma ORM, SQLite (PostgreSQL-ready), JWT + bcrypt, Jest + Supertest.

## Setup

### 1. Server (http://localhost:4000)
```bash
cd server
cp .env.example .env      # Windows: copy .env.example .env  (then set JWT_SECRET)
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

### 2. Client (http://localhost:5173)
```bash
cd client
npm install
npm run dev
```
Open http://localhost:5173. The client proxies `/api` to the server, so start the server first.

### Tests
```bash
cd server && npm test
```
37 automated tests cover each role against the API and the seven required scenarios (they use a separate `test.db`).

## Demo accounts (password `Password@123`)
| Role | Email |
|---|---|
| Admin | admin@rbtms.test |
| Manager | maya@rbtms.test, manoj@rbtms.test |
| Employee | esha@, ethan@, eva@, ejaz@rbtms.test |
| Inactive employee | ivan@rbtms.test |

## Screenshots

| | |
|---|---|
| **Login** ![Login](docs/screenshots/01-login.png) | **Admin dashboard** ![Admin dashboard](docs/screenshots/02-admin-dashboard.png) |
| **User management (Admin)** ![Users](docs/screenshots/03-users-admin.png) | **Manager: tasks and create form** ![Manager tasks](docs/screenshots/05-manager-tasks.png) |
| **Employee: own tasks and status** ![Employee tasks](docs/screenshots/07-employee-tasks.png) | **Task detail with comments** ![Comments](docs/screenshots/09-task-comments.png) |

### Required scenarios
| Scenario | Result | Screenshot |
|---|---|---|
| Employee opens a restricted page (Admin area) | 403 / "Access denied" | ![Denied](docs/screenshots/08-employee-denied.png) |
| Admin changes their own status or role | 403 "You cannot change your own status" | ![Self change](docs/screenshots/04-self-change-blocked.png) |
| Assigning a task to an inactive employee | 422 error shown in the UI | ![Inactive assign](docs/screenshots/06-inactive-assign-422.png) |
| All scenarios, automated | 37 tests passing | ![Tests](docs/screenshots/10-tests-passing.png) |

## Task priority filtering
The dashboard has an All / Low / Medium / High / Urgent filter. It calls `GET /tasks?priority=...`, and the server
combines the priority with the user's visibility scope: Admin sees all tasks, a Manager sees their own and their team's,
an Employee sees only tasks assigned to them. Filtering only reads data. Tests: `server/tests/priority-filter.test.js`.

## API (base `/api`)
| Area | Endpoints |
|---|---|
| Auth | `POST /auth/login`, `GET /auth/me` |
| Dashboards | `GET /dashboards/admin \| manager \| employee` |
| Users (Admin) | `GET/POST /users`, `PATCH /users/:id/role`, `PATCH /users/:id/status`, `GET /users/team` (Manager) |
| Tasks | `GET /tasks` (filters `status, priority, q, assigneeId, needsReassignment`), `POST /tasks` (Manager), `GET/PATCH/DELETE /tasks/:id`, `PATCH /tasks/:id/status` (Employee) |
| Comments | `GET/POST /tasks/:id/comments` |
| Audit | `GET /audit-logs` (Admin) |

Status codes: 401 not authenticated / deactivated, 403 wrong role, 404 task outside your scope (hidden),
422 business-rule violation (e.g. assigning to an inactive user), 429 rate limited.

## Write-up
See [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md) for the implementation summary and challenges.
