const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const prisma = require("../prisma");
const { loginLimiter } = require("../middleware/rateLimit");
const { validate } = require("../middleware/validate");
const { protect } = require("../middleware/authenticate");
const { AppError, asyncHandler } = require("../utils/errors");

const router = express.Router();
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10); // keeps timing similar for unknown emails

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

router.post("/login", loginLimiter, validate(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email }, include: { role: true } });
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) throw new AppError(401, "Invalid email or password");
  if (!user.isActive) throw new AppError(401, "Account is deactivated"); // scenario: deactivated users

  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "8h" });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role.name } });
}));

router.get("/me", protect, (req, res) => res.json({ user: req.user }));

module.exports = router;
