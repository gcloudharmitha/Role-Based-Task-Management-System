const request = require("supertest");
const app = require("../src/app");

const PASSWORD = "Password@123";
async function tokenFor(email) {
  const res = await request(app).post("/api/auth/login").send({ email, password: PASSWORD });
  return res.body.token;
}
const as = (token) => ({ Authorization: `Bearer ${token}` });
module.exports = { app, request, tokenFor, as, PASSWORD };
