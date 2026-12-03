require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

// Next: routes/auth, then middleware chain (rateLimit -> authenticate -> requireActive -> authorize -> ownership -> validate)

const port = process.env.PORT || 4000;
if (require.main === module) app.listen(port, () => console.log(`API on :${port}`));
module.exports = app;
