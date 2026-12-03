const jwt = require("jsonwebtoken");
const prisma = require("../prisma");
const { AppError, asyncHandler } = require("../utils/errors");

// Step 2 of the chain: verify the Bearer token and load the CURRENT user from the DB,
// so role/active changes take effect immediately (not just at next login).
const authenticate = asyncHandler(async (req, _res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) throw new AppError(401, "Authentication required");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }

  const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) }, include: { role: true } });
  if (!user) throw new AppError(401, "Invalid or expired token");

  req.user = { id: user.id, name: user.name, email: user.email, role: user.role.name, managerId: user.managerId, isActive: user.isActive };
  next();
});

// Step 3: deactivated users are blocked on every request.
const requireActive = (req, _res, next) =>
  req.user.isActive ? next() : next(new AppError(401, "Account is deactivated"));

module.exports = { authenticate, requireActive, protect: [authenticate, requireActive] };
