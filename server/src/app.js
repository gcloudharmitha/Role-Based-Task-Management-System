require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { generalLimiter } = require("./middleware/rateLimit");
const { AppError, errorHandler } = require("./utils/errors");

if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not set (copy .env.example to .env)");

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// Request chain: rate limit -> authenticate -> active -> authorize -> own/team -> validate -> controller
app.use("/api", generalLimiter);
app.use("/api/auth", require("./routes/auth"));
app.use("/api/dashboards", require("./routes/dashboards"));
app.use("/api/users", require("./routes/users"));
app.use("/api/tasks", require("./routes/tasks"));
app.use("/api/audit-logs", require("./routes/auditLogs"));
app.use("/api", (_req, _res, next) => next(new AppError(404, "Route not found")));
app.use(errorHandler);

module.exports = app;
