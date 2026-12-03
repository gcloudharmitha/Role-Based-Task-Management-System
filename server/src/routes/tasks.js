const express = require("express");
const prisma = require("../prisma");
const { protect } = require("../middleware/authenticate");
const { AppError, asyncHandler } = require("../utils/errors");
const { visibleTasksWhere } = require("../utils/taskScope");

const router = express.Router();
router.use(protect);

const include = { assignee: { select: { id: true, name: true } }, createdBy: { select: { id: true, name: true } } };

router.get("/", asyncHandler(async (req, res) => {
  const tasks = await prisma.task.findMany({ where: visibleTasksWhere(req.user), include, orderBy: { id: "asc" } });
  res.json({ tasks });
}));

// Own/team check: a task outside the user's scope looks exactly like a missing one (404).
router.get("/:id", asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw new AppError(404, "Task not found");
  const task = await prisma.task.findFirst({ where: { id, ...visibleTasksWhere(req.user) }, include });
  if (!task) throw new AppError(404, "Task not found");
  res.json({ task });
}));

module.exports = router;
