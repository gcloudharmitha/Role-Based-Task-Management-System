const prisma = require("../src/prisma");
const { app, request, tokenFor, as, PASSWORD } = require("./helpers");

afterAll(() => prisma.$disconnect());

const api = (method, path, token, body) => {
  const r = request(app)[method](path).set(as(token));
  return body ? r.send(body) : r;
};
const idOf = async (email) => (await prisma.user.findUnique({ where: { email } })).id;
let admin, maya, manoj, ethan, esha;
beforeAll(async () => {
  [admin, maya, manoj, ethan, esha] = await Promise.all(
    ["admin", "maya", "manoj", "ethan", "esha"].map((n) => tokenFor(`${n}@rbtms.test`))
  );
});

const newTask = async (token, extra = {}) => {
  const res = await api("post", "/api/tasks", token, { title: "Test task", assigneeId: await idOf("ethan@rbtms.test"), ...extra });
  expect(res.status).toBe(201);
  return res.body.task;
};
const newEmployee = async (email, managerEmail = "maya@rbtms.test") =>
  api("post", "/api/users", admin, { name: "Temp User", email, password: PASSWORD, role: "EMPLOYEE", managerId: await idOf(managerEmail) });

describe("User management (Admin)", () => {
  test("admin creates an employee; duplicate email -> 422; no password hash leaked", async () => {
    const res = await newEmployee("nina@rbtms.test");
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("EMPLOYEE");
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
    expect((await newEmployee("nina@rbtms.test")).status).toBe(422);
  });
  test("employee needs an active manager (422); weak password (400)", async () => {
    const noMgr = await api("post", "/api/users", admin, { name: "X", email: "x1@rbtms.test", password: PASSWORD, role: "EMPLOYEE" });
    expect(noMgr.status).toBe(422);
    const weak = await api("post", "/api/users", admin, { name: "X", email: "x2@rbtms.test", password: "123", role: "MANAGER" });
    expect(weak.status).toBe(400);
  });
  test("manager and employee cannot manage users -> 403", async () => {
    expect((await api("post", "/api/users", maya, {})).status).toBe(403);
    expect((await api("get", "/api/users", ethan)).status).toBe(403);
  });
  test("admin can list and filter users", async () => {
    const res = await api("get", "/api/users?role=MANAGER", admin);
    expect(res.status).toBe(200);
    expect(res.body.users.every((u) => u.role === "MANAGER")).toBe(true);
    expect((await api("get", "/api/users?role=BOSS", admin)).status).toBe(400);
  });
  test("manager sees own team only", async () => {
    const res = await api("get", "/api/users/team", maya);
    expect(res.status).toBe(200);
    const mayaId = await idOf("maya@rbtms.test");
    expect(res.body.users.every((u) => u.managerId === mayaId)).toBe(true);
  });
  test("scenario: self role change / self deactivation -> 403", async () => {
    const adminId = await idOf("admin@rbtms.test");
    const role = await api("patch", `/api/users/${adminId}/role`, admin, { role: "MANAGER" });
    expect(role.status).toBe(403);
    const status = await api("patch", `/api/users/${adminId}/status`, admin, { isActive: false });
    expect(status.status).toBe(403);
  });
  test("role change works; a manager with a team cannot be demoted (422)", async () => {
    const mia = (await newEmployee("mia@rbtms.test")).body.user;
    const promote = await api("patch", `/api/users/${mia.id}/role`, admin, { role: "MANAGER" });
    expect(promote.status).toBe(200);
    expect(promote.body.user.role).toBe("MANAGER");
    const mayaId = await idOf("maya@rbtms.test");
    const demote = await api("patch", `/api/users/${mayaId}/role`, admin, { role: "EMPLOYEE", managerId: await idOf("manoj@rbtms.test") });
    expect(demote.status).toBe(422);
  });
  test("scenario: deactivation blocks the user and flags their open tasks", async () => {
    const dave = (await newEmployee("dave@rbtms.test")).body.user;
    const daveToken = await tokenFor("dave@rbtms.test");
    const task = (await api("post", "/api/tasks", maya, { title: "Dave's task", assigneeId: dave.id })).body.task;

    const res = await api("patch", `/api/users/${dave.id}/status`, admin, { isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.flaggedTasks).toBe(1);
    expect((await api("get", "/api/tasks", daveToken)).status).toBe(401);
    expect((await request(app).post("/api/auth/login").send({ email: "dave@rbtms.test", password: PASSWORD })).status).toBe(401);
    expect((await api("get", `/api/tasks/${task.id}`, maya)).body.task.needsReassignment).toBe(true);
    // reassign clears the flag
    const re = await api("patch", `/api/tasks/${task.id}`, maya, { assigneeId: await idOf("ethan@rbtms.test") });
    expect(re.body.task.needsReassignment).toBe(false);
  });
});

describe("Task creation and assignment", () => {
  test("only managers create tasks: admin and employee -> 403", async () => {
    const body = { title: "Nope" };
    expect((await api("post", "/api/tasks", admin, body)).status).toBe(403);
    expect((await api("post", "/api/tasks", ethan, body)).status).toBe(403);
  });
  test("manager creates and assigns to a team member", async () => {
    const task = await newTask(maya, { priority: "HIGH" });
    expect(task.priority).toBe("HIGH");
    expect(task.assignee.name).toMatch(/Ethan/);
  });
  test("scenario: assigning to an inactive employee -> 422", async () => {
    const res = await api("post", "/api/tasks", maya, { title: "X", assigneeId: await idOf("ivan@rbtms.test") });
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/inactive/i);
  });
  test("cannot assign outside own team or to a non-employee -> 422", async () => {
    expect((await api("post", "/api/tasks", maya, { title: "X", assigneeId: await idOf("eva@rbtms.test") })).status).toBe(422);
    expect((await api("post", "/api/tasks", maya, { title: "X", assigneeId: await idOf("manoj@rbtms.test") })).status).toBe(422);
  });
  test("invalid input -> 400", async () => {
    expect((await api("post", "/api/tasks", maya, { title: "" })).status).toBe(400);
    expect((await api("post", "/api/tasks", maya, { title: "ok", priority: "SUPER" })).status).toBe(400);
  });
});

describe("Task update, status and delete", () => {
  test("manager edits own task; other manager 404; employee 403", async () => {
    const task = await newTask(maya);
    expect((await api("patch", `/api/tasks/${task.id}`, maya, { title: "Renamed" })).body.task.title).toBe("Renamed");
    expect((await api("patch", `/api/tasks/${task.id}`, manoj, { title: "Hacked" })).status).toBe(404);
    expect((await api("patch", `/api/tasks/${task.id}`, ethan, { title: "Hacked" })).status).toBe(403);
    expect((await api("patch", `/api/tasks/${task.id}`, maya, {})).status).toBe(400);
  });
  test("employee status flow and invalid transition -> 422", async () => {
    const task = await newTask(maya);
    const url = `/api/tasks/${task.id}/status`;
    expect((await api("patch", url, ethan, { status: "DONE" })).status).toBe(422); // TODO -> DONE not allowed
    expect((await api("patch", url, ethan, { status: "IN_PROGRESS" })).status).toBe(200);
    expect((await api("patch", url, ethan, { status: "DONE" })).body.task.status).toBe("DONE");
    expect((await api("patch", url, ethan, { status: "WAT" })).status).toBe(400);
  });
  test("status: colleague gets 404, manager and admin get 403", async () => {
    const task = await newTask(maya);
    const url = `/api/tasks/${task.id}/status`;
    expect((await api("patch", url, esha, { status: "IN_PROGRESS" })).status).toBe(404);
    expect((await api("patch", url, maya, { status: "IN_PROGRESS" })).status).toBe(403);
    expect((await api("patch", url, admin, { status: "IN_PROGRESS" })).status).toBe(403);
  });
  test("scenario: deleting a manager's task", async () => {
    const task = await newTask(maya);
    const url = `/api/tasks/${task.id}`;
    expect((await api("delete", url, ethan)).status).toBe(403); // employee
    expect((await api("delete", url, manoj)).status).toBe(404); // other manager
    expect((await api("delete", url, maya)).status).toBe(204); // owner
    expect((await api("get", url, maya)).status).toBe(404); // soft-deleted = hidden
    expect(await prisma.task.findUnique({ where: { id: task.id } })).toMatchObject({ isDeleted: true });
  });
  test("admin can delete any task", async () => {
    const task = await newTask(maya);
    expect((await api("delete", `/api/tasks/${task.id}`, admin)).status).toBe(204);
  });
});

describe("Comments, search and audit log", () => {
  test("comments: visible users can comment, others get 404", async () => {
    const task = await newTask(maya);
    const url = `/api/tasks/${task.id}/comments`;
    expect((await api("post", url, ethan, { body: "On it" })).status).toBe(201);
    expect((await api("post", url, esha, { body: "Hi" })).status).toBe(404);
    expect((await api("post", url, ethan, { body: "  " })).status).toBe(400);
    const list = await api("get", url, maya);
    expect(list.body.comments).toHaveLength(1);
    expect(list.body.comments[0].user.name).toMatch(/Ethan/);
  });
  test("search and filters", async () => {
    const done = await api("get", "/api/tasks?status=DONE", admin);
    expect(done.body.tasks.length).toBeGreaterThan(0);
    expect(done.body.tasks.every((t) => t.status === "DONE")).toBe(true);
    const q = await api("get", "/api/tasks?q=Design", admin);
    expect(q.body.tasks.some((t) => t.title === "Design login page")).toBe(true);
    expect((await api("get", "/api/tasks?status=BAD", admin)).status).toBe(400);
    const own = await api("get", "/api/tasks?status=DONE", esha);
    expect(own.body.tasks.every((t) => t.assignee.name.match(/Esha/))).toBe(true);
  });
  test("audit log is Admin only and records actions", async () => {
    const res = await api("get", "/api/audit-logs", admin);
    expect(res.status).toBe(200);
    expect(res.body.logs.some((l) => l.action === "TASK_CREATED")).toBe(true);
    expect((await api("get", "/api/audit-logs", maya)).status).toBe(403);
  });
});
