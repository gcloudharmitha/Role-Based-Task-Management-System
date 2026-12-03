const express = require("express");
const prisma = require("../prisma");
const { protect } = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const { asyncHandler } = require("../utils/errors");
const { ADMIN } = require("../utils/roles");

const router = express.Router();
router.get("/", protect, authorize(ADMIN), asyncHandler(async (_req, res) => {
  const logs = await prisma.auditLog.findMany({ orderBy: { id: "desc" }, take: 100, include: { actor: { select: { id: true, name: true } } } });
  res.json({ logs });
}));
module.exports = router;
