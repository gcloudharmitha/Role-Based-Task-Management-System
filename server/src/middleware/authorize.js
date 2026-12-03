const { AppError } = require("../utils/errors");

// Step 4: role check -> 403 when the role is not allowed.
const authorize = (...roles) => (req, _res, next) =>
  roles.includes(req.user.role) ? next() : next(new AppError(403, "You do not have permission to access this resource"));

module.exports = { authorize };
