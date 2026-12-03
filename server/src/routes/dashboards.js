const express = require("express");
const prisma = require("../prisma");
const { protect } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { asyncHandler } = require("../utils/errors");
const { visibleTasksWhere } = require("../utils/taskScope");
const { ADMIN, MANAGER, EMPLOYEE } = require("../utils/roles");

const router = express.Router();
router.use(protect);

const statusCounts = async (user) => {
  const rows = await prisma.task.groupBy({ by: ["status"], where: visibleTasksWhere(user), _count: { _all: true } });
  return Object.fromEntries(rows.map((r) => [r.status, r._count._all]));
};

router.get("/admin", authorize(ADMIN), asyncHandler(async (req, res) => {
  const [users, activeUsers] = await Promise.all([prisma.user.count(), prisma.user.count({ where: { isActive: true } })]);
  res.json({ role: ADMIN, users, activeUsers, tasksByStatus: await statusCounts(req.user) });
}));

router.get("/manager", authorize(MANAGER), asyncHandler(async (req, res) => {
  const team = await prisma.user.count({ where: { managerId: req.user.id } });
  res.json({ role: MANAGER, teamSize: team, tasksByStatus: await statusCounts(req.user) });
}));

router.get("/employee", authorize(EMPLOYEE), asyncHandler(async (req, res) => {
  res.json({ role: EMPLOYEE, tasksByStatus: await statusCounts(req.user) });
}));

module.exports = router;
