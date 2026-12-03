const prisma = require("../src/prisma");
const { app, request, tokenFor, as } = require("./helpers");

// All fixtures share this tag, so other test files' tasks do not affect the results.
const TAG = "PRIOFILTER";
const LEVELS = ["LOW", "MEDIUM", "HIGH"];
const tokens = {};

const list = (who, query = "") => request(app).get(`/api/tasks?q=${TAG}${query}`).set(as(tokens[who]));
const titles = (res) => res.body.tasks.map((t) => t.title).sort();
const expected = (people, levels) => people.flatMap((p) => levels.map((l) => `${TAG} ${p} ${l}`)).sort();
const idOf = async (name) => (await prisma.user.findUnique({ where: { email: `${name}@rbtms.test` } })).id;
const snapshot = () => prisma.task.findMany({ where: { title: { startsWith: TAG } }, orderBy: { id: "asc" } });

// Who should see whose tasks. Esha and Ethan are on Maya's team, Eva is on Manoj's.
const SCOPE = {
  admin: ["esha", "ethan", "eva"],
  maya: ["esha", "ethan"],
  manoj: ["eva"],
  esha: ["esha"],
  ethan: ["ethan"],
  eva: ["eva"],
};

beforeAll(async () => {
  for (const name of Object.keys(SCOPE)) tokens[name] = await tokenFor(`${name}@rbtms.test`);
  for (const [manager, person] of [["maya", "esha"], ["maya", "ethan"], ["manoj", "eva"]]) {
    for (const priority of LEVELS) {
      const res = await request(app).post("/api/tasks").set(as(tokens[manager]))
        .send({ title: `${TAG} ${person} ${priority}`, priority, assigneeId: await idOf(person) });
      expect(res.status).toBe(201);
    }
  }
});

afterAll(async () => {
  await prisma.task.updateMany({ where: { title: { startsWith: TAG } }, data: { isDeleted: true } });
  await prisma.$disconnect();
});

describe.each(Object.entries(SCOPE))("priority filter as %s", (who, people) => {
  test("no filter returns every priority within scope", async () => {
    const res = await list(who);
    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(expected(people, LEVELS));
  });

  test.each(LEVELS)("%s returns only that priority within scope", async (level) => {
    const res = await list(who, `&priority=${level}`);
    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(expected(people, [level]));
  });
});

describe("priority filter safety", () => {
  test("assigneeId cannot widen an employee's scope", async () => {
    const res = await list("esha", `&priority=HIGH&assigneeId=${await idOf("eva")}`);
    expect(res.body.tasks).toEqual([]);
  });

  test("invalid priority -> 400, no token -> 401", async () => {
    expect((await list("admin", "&priority=SUPER")).status).toBe(400);
    expect((await request(app).get("/api/tasks?priority=LOW")).status).toBe(401);
  });

  test("filtering does not change task data", async () => {
    const before = await snapshot();
    for (const level of LEVELS) await list("admin", `&priority=${level}`);
    expect(await snapshot()).toEqual(before);
  });
});
