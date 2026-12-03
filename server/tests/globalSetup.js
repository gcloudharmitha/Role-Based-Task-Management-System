const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

module.exports = async () => {
  const env = { ...process.env, DATABASE_URL: "file:./test.db" };
  for (const f of ["test.db", "test.db-journal"]) fs.rmSync(path.join(__dirname, "..", "prisma", f), { force: true });
  execSync("npx prisma migrate deploy", { cwd: path.join(__dirname, ".."), env, stdio: "inherit" });
  execSync("node prisma/seed.js", { cwd: path.join(__dirname, ".."), env, stdio: "inherit" });
};
