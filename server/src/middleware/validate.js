const { AppError } = require("../utils/errors");

// Step 6: validate input with a Zod schema -> 400 on malformed input.
const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return next(new AppError(400, "Validation failed", result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }))));
  }
  req.body = result.data;
  next();
};
module.exports = { validate };
