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

_Screenshots and the implementation/challenges write-up will be added at the end._
