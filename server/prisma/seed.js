// Dev-only seed data. Every account uses the same demo password.
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();
const DEMO_PASSWORD = "Password@123";

async function main() {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const roles = {};
  for (const name of ["ADMIN", "MANAGER", "EMPLOYEE"]) {
    roles[name] = await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
  }

  const mk = (name, email, role, managerId = null, isActive = true) =>
    prisma.user.upsert({
      where: { email },
      update: {},
      create: { name, email, passwordHash: hash, roleId: roles[role].id, managerId, isActive },
    });

  const admin = await mk("Alex Admin", "admin@rbtms.test", "ADMIN");
  const m1 = await mk("Maya Manager", "maya@rbtms.test", "MANAGER");
  const m2 = await mk("Manoj Manager", "manoj@rbtms.test", "MANAGER");

  const e1 = await mk("Esha Employee", "esha@rbtms.test", "EMPLOYEE", m1.id);
  const e2 = await mk("Ethan Employee", "ethan@rbtms.test", "EMPLOYEE", m1.id);
  const e3 = await mk("Eva Employee", "eva@rbtms.test", "EMPLOYEE", m2.id);
  const e4 = await mk("Ejaz Employee", "ejaz@rbtms.test", "EMPLOYEE", m2.id);
  // Inactive employee: used for the "assign to inactive user" and "deactivated login" scenarios
  const inactive = await mk("Ivan Inactive", "ivan@rbtms.test", "EMPLOYEE", m1.id, false);

  if ((await prisma.task.count()) === 0) {
    const day = 86400000;
    await prisma.task.createMany({
      data: [
        { title: "Design login page", status: "DONE", priority: "HIGH", createdById: m1.id, assigneeId: e1.id, dueDate: new Date(Date.now() - day) },
        { title: "Write API docs", status: "IN_PROGRESS", priority: "MEDIUM", createdById: m1.id, assigneeId: e2.id, dueDate: new Date(Date.now() + 3 * day) },
        { title: "Fix dashboard bug", status: "TODO", priority: "URGENT", createdById: m2.id, assigneeId: e3.id, dueDate: new Date(Date.now() + day) },
        { title: "Prepare sprint report", status: "TODO", priority: "LOW", createdById: m2.id, assigneeId: e4.id, dueDate: new Date(Date.now() + 7 * day) },
        // Open task on an inactive user: flagged for reassignment
        { title: "Migrate old records", status: "TODO", priority: "MEDIUM", createdById: m1.id, assigneeId: inactive.id, needsReassignment: true },
      ],
    });
  }

  console.log("Seeded. Demo password for all users:", DEMO_PASSWORD);
  console.log("Admin:", admin.email, "| Managers:", m1.email, m2.email, "| Inactive:", inactive.email);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
