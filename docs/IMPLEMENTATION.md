# Implementation and Challenges

## What I built
A role-based task management web app with three roles (Admin, Manager, Employee). The React client talks to an
Express API backed by SQLite through Prisma. The PRD and Design Document were written first; the code follows them.

- **Authentication:** login returns a JWT (Bearer token). Passwords are hashed with bcrypt.
- **Authorization on the backend:** every protected request goes through the same chain: rate limit, authenticate,
  active-user check, role check, own/team check, input validation, then the controller. The UI hides buttons a role
  cannot use, but the server is what actually decides.
- **Features:** role-based dashboards, user and role management (Admin), task creation and assignment (Manager),
  status updates (Employee), comments, search and filters, soft delete for tasks, and a small audit log.
- **Tests:** 37 Jest + Supertest tests run each role against the endpoints and cover all seven required scenarios.
  They use a separate `test.db`, so the development data is never touched.

## The seven scenarios
| Scenario | How it is handled | Result |
|---|---|---|
| Employee opens the Admin dashboard | Role check on `/dashboards/admin` | 403 |
| User changes their own role | Self-change guard | 403 |
| Employee views someone else's task | Task visibility scope, existence hidden | 404 |
| Deleting a manager's task | Employee blocked by role; other managers cannot see it; only the owner or an Admin can delete | 403 / 404 |
| Deactivated user | Checked at login and on every request, so an old token stops working | 401 |
| Assigning to an inactive employee | Business-rule check | 422 |
| Restricted pages | UI guard plus the same rule on the API | 403 |

## Challenges and how I solved them
1. **Enforcing permissions on the server, not only in the UI.** Hiding a button is not security. I put all checks in
   middleware and wrote tests that call the API directly as each role. Returning 404 (not 403) for another user's task
   avoids revealing that it exists.
2. **Deactivated users with valid tokens.** A JWT stays valid until it expires, so a deactivated user could keep working.
   The server reloads the user from the database on every request and rejects inactive accounts. Deactivation also
   flags the user's open tasks for reassignment.
3. **SQLite has no enums in Prisma.** Roles, status and priority are stored as strings and validated with Zod, so the
   database stays PostgreSQL-ready without schema changes.
4. **Test isolation.** The tests first used the development database, which made them depend on existing data. I moved them
   to a separate `test.db` that is created and seeded before each run, and made one count-based test less brittle.
5. **Git setup.** The new GitHub repository already contained a README, so the first push was rejected. I pulled with
   `--allow-unrelated-histories`, resolved the README conflict by keeping my version, and pushed. I also kept `.env` and
   database files out of Git with `.gitignore`.
6. **Working on Windows.** Several commands failed because they were run in the wrong folder, and the server failed to start
   once because port 4000 was still in use. Checking the current folder first and stopping old server processes fixed these.

## Assumptions and open questions (sent to the team lead)
- Admin cannot create or assign tasks (current design).
- One manager per employee.
- Bearer token in the `Authorization` header (a cookie would need CSRF protection).
- Tasks are soft-deleted.
- The audit log is a bonus; its API exists but there is no page for it in the UI.

I built to these assumptions while waiting for the review; each is a small change if the answer differs.

## Known limitations and next steps
- The token is kept in `localStorage`, which is simple but exposed to XSS; an HTTP-only cookie with CSRF protection
  would be safer for production.
- No refresh tokens, pagination or frontend automated tests yet.
- The "last active Admin" guard exists, but because users cannot change their own status, only a second Admin could reach it.
- Task editing in the UI is limited to reassigning; the API supports editing other fields.
