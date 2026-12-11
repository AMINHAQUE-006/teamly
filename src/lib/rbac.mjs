import { AppError } from "./domain.mjs";

export const ROLES = Object.freeze({
  admin: { label: "Super Admin", rank: 100 },
  manager: { label: "HR / Manager", rank: 50 },
  employee: { label: "Employee", rank: 10 },
});
const personal = [
  "leave.apply",
  "balances.viewOwn",
  "holidays.view",
  "availability.view",
  "profile.manage",
  "departments.view",
];
const operational = [
  "employees.view",
  "departments.manage",
  "leave.review",
  "leaveTypes.manage",
  "balances.manage",
  "holidays.manage",
  "dashboard.operational",
  "ai.query",
];
export const PERMISSIONS = Object.freeze({
  employee: personal,
  manager: [...personal, ...operational],
  admin: [
    ...personal,
    ...operational,
    "employees.create",
    "employees.modify",
    "roles.assign",
    "settings.manage",
    "audit.view",
  ],
});
export const getRoleRank = (role) => ROLES[role]?.rank || 0;
export const hasPermission = (actor, permission) =>
  actor?.active !== false &&
  !!PERMISSIONS[typeof actor === "string" ? actor : actor?.role]?.includes(
    permission,
  );
export function requirePermission(actor, permission) {
  if (!hasPermission(actor, permission))
    throw new AppError(
      403,
      "FORBIDDEN",
      "You do not have permission for this operation.",
    );
}
export function canReviewLeave(actor, requester) {
  return (
    !!requester &&
    Object.hasOwn(ROLES, requester.role) &&
    !!actor?.uid &&
    !!(requester.uid || requester.id) &&
    !!actor.organizationId &&
    hasPermission(actor, "leave.review") &&
    requester.active !== false &&
    actor.uid !== (requester.uid || requester.id) &&
    actor.organizationId === requester.organizationId &&
    getRoleRank(actor.role) > getRoleRank(requester.role)
  );
}
export const canManageUser = (actor, target) =>
  !!target &&
  !!actor?.organizationId &&
  hasPermission(actor, "employees.modify") &&
  actor.organizationId === target.organizationId;
export const canManageBalance = (actor, target) =>
  !!target &&
  !!actor?.organizationId &&
  hasPermission(actor, "balances.manage") &&
  actor.organizationId === target.organizationId &&
  (actor.role === "admin" ||
    (target.role === "employee" && actor.uid !== target.uid));
export const NAVIGATION = [
  ["dashboard", "Dashboard"],
  ["intelligence", "Teamly Intelligence", "ai.query"],
  ["employees", "Employees", "employees.view"],
  ["departments", "Departments", "departments.manage"],
  ["leave", "My Leave", "leave.apply"],
  ["requests", "Leave Requests", "leave.review"],
  ["balances", "Leave Balances", "balances.viewOwn"],
  ["holidays", "Holidays", "holidays.view"],
  ["calendar", "Calendar", "availability.view"],
  ["notifications", "Notifications"],
  ["settings", "Settings", "settings.manage"],
  ["profile", "My Profile", "profile.manage"],
];
export const navigationFor = (actor) =>
  NAVIGATION.filter(
    ([, , permission]) => !permission || hasPermission(actor, permission),
  ).map(([path, label]) => [
    path,
    path === "employees" && actor.role === "manager"
      ? "Employee Directory"
      : path === "balances" && actor.role === "employee"
        ? "My Balances"
        : label,
  ]);
