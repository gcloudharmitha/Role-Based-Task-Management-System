# Role-Based Task Management System (RBTMS)

Admin / Manager / Employee task management with backend-enforced RBAC.

## Setup (server)
```bash
cd server
cp .env.example .env
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```
Health check: http://localhost:4000/api/health

## Seed accounts (password `Password@123`)
| Role | Email |
|---|---|
| Admin | admin@rbtms.test |
| Manager | maya@rbtms.test, manoj@rbtms.test |
| Employee | esha@, ethan@, eva@, ejaz@rbtms.test |
| Inactive employee | ivan@rbtms.test |

_Client setup, screenshots and the implementation write-up will be added as the build progresses._
