const { AppError } = require("../utils/errors");

// Step 6: validate input with a Zod schema -> 400 on malformed input.
// source: "body" (default) or "query".
const validate = (schema, source = "body") => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    return next(new AppError(400, "Validation failed", result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }))));
  }
  req[source] = result.data;
  next();
};
module.exports = { validate };
