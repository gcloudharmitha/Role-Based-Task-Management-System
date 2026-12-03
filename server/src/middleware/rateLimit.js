const rateLimit = require("express-rate-limit");

const skip = () => process.env.NODE_ENV === "test";
const make = (limit, windowMs, message) =>
  rateLimit({ windowMs, limit, skip, standardHeaders: true, legacyHeaders: false, message: { error: message } });

module.exports = {
  generalLimiter: make(300, 15 * 60 * 1000, "Too many requests, please try again later"),
  loginLimiter: make(10, 15 * 60 * 1000, "Too many login attempts, please try again later"),
};
