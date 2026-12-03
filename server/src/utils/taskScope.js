const { ADMIN, MANAGER } = require("./roles");

// Which (non-deleted) tasks a user is allowed to see. Anything outside this
// scope is answered with 404 so its existence is not revealed.
function visibleTasksWhere(user) {
  const base = { isDeleted: false };
  if (user.role === ADMIN) return base;
  if (user.role === MANAGER) {
    return { ...base, OR: [{ createdById: user.id }, { assignee: { managerId: user.id } }] };
  }
  return { ...base, assigneeId: user.id };
}
module.exports = { visibleTasksWhere };
