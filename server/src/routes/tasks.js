const express = require("express");
const { z } = require("zod");
const prisma = require("../prisma");
const { protect } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { AppError, asyncHandler } = require("../utils/errors");
const { visibleTasksWhere } = require("../utils/taskScope");
const { audit } = require("../utils/audit");
const { ADMIN, MANAGER, EMPLOYEE } = require("../utils/roles");

const router = express.Router();
router.use(protect);

const PRIORITY = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const STATUS = ["TODO", "IN_PROGRESS", "DONE"];
// Allowed status moves. Keep in sync with the task lifecycle in the Design Document.
const NEXT = { TODO: ["IN_PROGRESS"], IN_PROGRESS: ["TODO", "DONE"], DONE: ["IN_PROGRESS"] };

const include = { assignee: { select: { id: true, name: true } }, createdBy: { select: { id: true, name: true } } };

const f = {
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullable(),
  priority: z.enum(PRIORITY),
  dueDate: z.coerce.date().nullable(),
  assigneeId: z.number().int().positive().nullable(),
};
const createSchema = z.object({
  title: f.title, description: f.description.optional(), priority: f.priority.optional(),
  dueDate: f.dueDate.optional(), assigneeId: f.assigneeId.optional(),
});
const updateSchema = z.object({
  title: f.title.optional(), description: f.description.optional(), priority: f.priority.optional(),
  dueDate: f.dueDate.optional(), assigneeId: f.assigneeId.optional(),
}).refine((o) => Object.values(o).some((v) => v !== undefined), "Provide at least one field to update");
const statusSchema = z.object({ status: z.enum(STATUS) });
const commentSchema = z.object({ body: z.string().trim().min(1).max(1000) });
const listQuery = z.object({
  status: z.enum(STATUS).optional(),
  priority: z.enum(PRIORITY).optional(),
  q: z.string().trim().max(100).optional(),
  assigneeId: z.coerce.number().int().positive().optional(),
  needsReassignment: z.enum(["true"]).optional(),
});

// Own/team check: a task outside the user's scope looks exactly like a missing one (404).
async function loadVisible(user, rawId) {
  const id = Number(rawId);
  const task = Number.isInteger(id) ? await prisma.task.findFirst({ where: { id, ...visibleTasksWhere(user) }, include }) : null;
  if (!task) throw new AppError(404, "Task not found");
  return task;
}

// Business rules for assignment -> 422
async function assertAssignable(manager, assigneeId) {
  if (assigneeId == null) return;
  const u = await prisma.user.findUnique({ where: { id: assigneeId }, include: { role: true } });
  if (!u || u.role.name !== EMPLOYEE || u.managerId !== manager.id) throw new AppError(422, "Assignee must be an employee on your team");
  if (!u.isActive) throw new AppError(422, "Cannot assign tasks to an inactive user"); // scenario: inactive assignee
}

const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

router.get("/", validate(listQuery, "query"), asyncHandler(async (req, res) => {
  const { status, priority, q, assigneeId, needsReassignment } = req.query;
  const filters = clean({ status, priority, assigneeId, needsReassignment: needsReassignment ? true : undefined });
  const where = { AND: [visibleTasksWhere(req.user), filters, q ? { title: { contains: q } } : {}] };
  const tasks = await prisma.task.findMany({ where, include, orderBy: { id: "asc" } });
  res.json({ tasks });
}));

// Only Managers create tasks (Admin cannot).
router.post("/", authorize(MANAGER), validate(createSchema), asyncHandler(async (req, res) => {
  await assertAssignable(req.user, req.body.assigneeId);
  const task = await prisma.task.create({ data: { ...clean(req.body), createdById: req.user.id }, include });
  await audit(req.user.id, "TASK_CREATED", "Task", task.id);
  res.status(201).json({ task });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  res.json({ task: await loadVisible(req.user, req.params.id) });
}));

router.patch("/:id", authorize(MANAGER), validate(updateSchema), asyncHandler(async (req, res) => {
  const task = await loadVisible(req.user, req.params.id);
  if (task.createdById !== req.user.id) throw new AppError(403, "You can only edit tasks you created");
  const data = clean(req.body);
  if (data.assigneeId !== undefined) {
    await assertAssignable(req.user, data.assigneeId);
    if (data.assigneeId !== null) data.needsReassignment = false;
  }
  const [updated] = await prisma.$transaction([
    prisma.task.update({ where: { id: task.id }, data, include }),
    audit(req.user.id, "TASK_UPDATED", "Task", task.id, { fields: Object.keys(data) }),
  ]);
  res.json({ task: updated });
}));

// Employees update the status of tasks assigned to them.
router.patch("/:id/status", authorize(EMPLOYEE), validate(statusSchema), asyncHandler(async (req, res) => {
  const task = await loadVisible(req.user, req.params.id);
  const { status } = req.body;
  if (!NEXT[task.status].includes(status)) {
    throw new AppError(422, `Cannot move a task from ${task.status} to ${status}`);
  }
  const [updated] = await prisma.$transaction([
    prisma.task.update({ where: { id: task.id }, data: { status }, include }),
    audit(req.user.id, "TASK_STATUS_CHANGED", "Task", task.id, { from: task.status, to: status }),
  ]);
  res.json({ task: updated });
}));

// Soft delete: Admin any task, Manager only their own.
router.delete("/:id", authorize(ADMIN, MANAGER), asyncHandler(async (req, res) => {
  const task = await loadVisible(req.user, req.params.id);
  if (req.user.role === MANAGER && task.createdById !== req.user.id) throw new AppError(403, "You can only delete tasks you created");
  await prisma.$transaction([
    prisma.task.update({ where: { id: task.id }, data: { isDeleted: true } }),
    audit(req.user.id, "TASK_DELETED", "Task", task.id),
  ]);
  res.status(204).end();
}));

router.get("/:id/comments", asyncHandler(async (req, res) => {
  const task = await loadVisible(req.user, req.params.id);
  const comments = await prisma.comment.findMany({
    where: { taskId: task.id }, orderBy: { id: "asc" }, include: { user: { select: { id: true, name: true } } },
  });
  res.json({ comments });
}));

router.post("/:id/comments", validate(commentSchema), asyncHandler(async (req, res) => {
  const task = await loadVisible(req.user, req.params.id);
  const comment = await prisma.comment.create({
    data: { taskId: task.id, userId: req.user.id, body: req.body.body },
    include: { user: { select: { id: true, name: true } } },
  });
  res.status(201).json({ comment });
}));

module.exports = router;
