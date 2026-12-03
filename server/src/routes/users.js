const express = require("express");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const prisma = require("../prisma");
const { protect } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { AppError, asyncHandler } = require("../utils/errors");
const { audit } = require("../utils/audit");
const { ADMIN, MANAGER, EMPLOYEE } = require("../utils/roles");

const router = express.Router();
router.use(protect);

const select = { id: true, name: true, email: true, isActive: true, managerId: true, createdAt: true, role: { select: { name: true } } };
const shape = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role.name, managerId: u.managerId, isActive: u.isActive, createdAt: u.createdAt });
const ROLES = [ADMIN, MANAGER, EMPLOYEE];

async function getUser(rawId) {
  const id = Number(rawId);
  const user = Number.isInteger(id) ? await prisma.user.findUnique({ where: { id }, select }) : null;
  if (!user) throw new AppError(404, "User not found");
  return user;
}

async function assertManager(managerId, selfId) {
  const m = managerId ? await prisma.user.findUnique({ where: { id: managerId }, include: { role: true } }) : null;
  if (!m || m.id === selfId || m.role.name !== MANAGER || !m.isActive) {
    throw new AppError(422, "managerId must reference an active manager");
  }
}

// Safety net: the last active Admin can never be demoted or deactivated.
async function assertNotLastAdmin(target) {
  if (target.role.name !== ADMIN || !target.isActive) return;
  const others = await prisma.user.count({ where: { isActive: true, id: { not: target.id }, role: { name: ADMIN } } });
  if (others === 0) throw new AppError(422, "Cannot demote or deactivate the last active Admin");
}

// Manager: my team (used when assigning tasks)
router.get("/team", authorize(MANAGER), asyncHandler(async (req, res) => {
  const team = await prisma.user.findMany({ where: { managerId: req.user.id }, select, orderBy: { id: "asc" } });
  res.json({ users: team.map(shape) });
}));

// Everything below is Admin only
router.use(authorize(ADMIN));

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(ROLES).optional(),
  isActive: z.enum(["true", "false"]).optional(),
});

router.get("/", validate(listQuery, "query"), asyncHandler(async (req, res) => {
  const { q, role, isActive } = req.query;
  const where = {
    ...(q && { OR: [{ name: { contains: q } }, { email: { contains: q } }] }),
    ...(role && { role: { name: role } }),
    ...(isActive && { isActive: isActive === "true" }),
  };
  const users = await prisma.user.findMany({ where, select, orderBy: { id: "asc" } });
  res.json({ users: users.map(shape) });
}));

const createSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(100),
  role: z.enum(ROLES),
  managerId: z.number().int().positive().nullable().optional(),
});

router.post("/", validate(createSchema), asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  let managerId = null;
  if (role === EMPLOYEE) {
    await assertManager(req.body.managerId);
    managerId = req.body.managerId;
  }
  if (await prisma.user.findUnique({ where: { email } })) throw new AppError(422, "Email is already in use");

  const roleRow = await prisma.role.findUnique({ where: { name: role } });
  const created = await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 10), roleId: roleRow.id, managerId },
    select,
  });
  await audit(req.user.id, "USER_CREATED", "User", created.id, { role });
  res.status(201).json({ user: shape(created) });
}));

const roleSchema = z.object({ role: z.enum(ROLES), managerId: z.number().int().positive().nullable().optional() });

router.patch("/:id/role", validate(roleSchema), asyncHandler(async (req, res) => {
  const target = await getUser(req.params.id);
  if (target.id === req.user.id) throw new AppError(403, "You cannot change your own role"); // scenario: self role change

  const { role: newRole } = req.body;
  if (target.role.name === ADMIN && newRole !== ADMIN) await assertNotLastAdmin(target);
  if (target.role.name === MANAGER && newRole !== MANAGER) {
    const team = await prisma.user.count({ where: { managerId: target.id } });
    if (team > 0) throw new AppError(422, "Reassign this manager's team before changing their role");
  }

  let managerId = null;
  if (newRole === EMPLOYEE) {
    await assertManager(req.body.managerId, target.id);
    managerId = req.body.managerId;
  }
  const roleRow = await prisma.role.findUnique({ where: { name: newRole } });
  const [updated] = await prisma.$transaction([
    prisma.user.update({ where: { id: target.id }, data: { roleId: roleRow.id, managerId }, select }),
    audit(req.user.id, "USER_ROLE_CHANGED", "User", target.id, { from: target.role.name, to: newRole }),
  ]);
  res.json({ user: shape(updated) });
}));

const statusSchema = z.object({ isActive: z.boolean() });

router.patch("/:id/status", validate(statusSchema), asyncHandler(async (req, res) => {
  const target = await getUser(req.params.id);
  if (target.id === req.user.id) throw new AppError(403, "You cannot change your own status");

  const { isActive } = req.body;
  if (!isActive) await assertNotLastAdmin(target);

  // Soft deactivation: open tasks of the user are flagged for reassignment.
  const ops = [
    prisma.user.update({ where: { id: target.id }, data: { isActive }, select }),
    audit(req.user.id, isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED", "User", target.id),
  ];
  if (!isActive) {
    ops.push(prisma.task.updateMany({
      where: { assigneeId: target.id, isDeleted: false, status: { not: "DONE" } },
      data: { needsReassignment: true },
    }));
  }
  const [updated, , flagged] = await prisma.$transaction(ops);
  res.json({ user: shape(updated), flaggedTasks: flagged ? flagged.count : 0 });
}));

module.exports = router;
