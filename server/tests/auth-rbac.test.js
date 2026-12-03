const jwt = require("jsonwebtoken");
const prisma = require("../src/prisma");
const { app, request, tokenFor, as, PASSWORD } = require("./helpers");

afterAll(() => prisma.$disconnect());

describe("Authentication (401)", () => {
  test("login succeeds and returns token + role", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "admin@rbtms.test", password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.role).toBe("ADMIN");
  });
  test("wrong password -> 401", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "admin@rbtms.test", password: "nope" });
    expect(res.status).toBe(401);
  });
  test("malformed login body -> 400", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "not-an-email" });
    expect(res.status).toBe(400);
  });
  test("no token -> 401", async () => {
    expect((await request(app).get("/api/tasks")).status).toBe(401);
  });
  test("invalid token -> 401", async () => {
    expect((await request(app).get("/api/tasks").set(as("garbage"))).status).toBe(401);
  });
});

describe("Scenario: deactivated users (401)", () => {
  test("inactive user cannot log in", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "ivan@rbtms.test", password: PASSWORD });
    expect(res.status).toBe(401);
  });
  test("an already-issued token stops working once the user is inactive", async () => {
    const ivan = await prisma.user.findUnique({ where: { email: "ivan@rbtms.test" } });
    const token = jwt.sign({ sub: ivan.id }, process.env.JWT_SECRET);
    expect((await request(app).get("/api/tasks").set(as(token))).status).toBe(401);
  });
});

describe("Scenario: restricted pages / role checks (403)", () => {
  test("employee -> admin dashboard = 403", async () => {
    const t = await tokenFor("esha@rbtms.test");
    expect((await request(app).get("/api/dashboards/admin").set(as(t))).status).toBe(403);
  });
  test("manager -> admin dashboard = 403", async () => {
    const t = await tokenFor("maya@rbtms.test");
    expect((await request(app).get("/api/dashboards/admin").set(as(t))).status).toBe(403);
  });
  test("admin -> admin dashboard = 200", async () => {
    const t = await tokenFor("admin@rbtms.test");
    const res = await request(app).get("/api/dashboards/admin").set(as(t));
    expect(res.status).toBe(200);
    expect(res.body.users).toBeGreaterThanOrEqual(8);
  });
  test("admin -> manager dashboard = 403", async () => {
    const t = await tokenFor("admin@rbtms.test");
    expect((await request(app).get("/api/dashboards/manager").set(as(t))).status).toBe(403);
  });
});

// Seed order on a fresh DB: 1 Design login page (Maya->Esha), 2 API docs (Maya->Ethan), 3 Fix bug (Manoj->Eva)
describe("Scenario: viewing others' tasks (404)", () => {
  test("employee sees own task, not a colleague's", async () => {
    const t = await tokenFor("esha@rbtms.test");
    expect((await request(app).get("/api/tasks/1").set(as(t))).status).toBe(200);
    expect((await request(app).get("/api/tasks/2").set(as(t))).status).toBe(404);
  });
  test("employee list only contains own tasks", async () => {
    const t = await tokenFor("esha@rbtms.test");
    const res = await request(app).get("/api/tasks").set(as(t));
    expect(res.body.tasks.map((x) => x.id)).toEqual([1]);
  });
  test("manager cannot see another manager's task", async () => {
    const t = await tokenFor("maya@rbtms.test");
    expect((await request(app).get("/api/tasks/3").set(as(t))).status).toBe(404);
  });
  test("admin can view any task", async () => {
    const t = await tokenFor("admin@rbtms.test");
    expect((await request(app).get("/api/tasks/3").set(as(t))).status).toBe(200);
  });
  test("non-numeric and missing ids -> 404", async () => {
    const t = await tokenFor("admin@rbtms.test");
    expect((await request(app).get("/api/tasks/abc").set(as(t))).status).toBe(404);
    expect((await request(app).get("/api/tasks/9999").set(as(t))).status).toBe(404);
  });
});
