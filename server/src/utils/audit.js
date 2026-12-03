const prisma = require("../prisma");

// Returns an un-awaited Prisma promise so it can be used inside prisma.$transaction([...]).
const audit = (actorId, action, entity, entityId, meta) =>
  prisma.auditLog.create({
    data: { actorId, action, entity, entityId, meta: meta ? JSON.stringify(meta) : null },
  });

module.exports = { audit };
