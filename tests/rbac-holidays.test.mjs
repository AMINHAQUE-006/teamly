import test from "node:test";
import assert from "node:assert/strict";
import {
  ROLES,
  hasPermission,
  canReviewLeave,
  canManageBalance,
  navigationFor,
} from "../src/lib/rbac.mjs";
import { leaveImpact } from "../src/lib/holiday-rules.mjs";
import {
  employeeSchema,
  employeePatch,
  holidaySchema,
} from "../src/lib/validation/schemas.js";
import { passwordSchema } from "../src/lib/password-policy.mjs";
import { changeOwnPassword } from "../src/lib/change-password.mjs";
const employee = {
  uid: "employee",
  role: "employee",
  active: true,
  organizationId: "a",
  departmentId: "d",
};
const manager = { ...employee, uid: "manager", role: "manager" },
  admin = { ...employee, uid: "admin", role: "admin" };
test("exactly three canonical roles have explicit permission boundaries", () => {
  assert.deepEqual(Object.keys(ROLES), ["admin", "manager", "employee"]);
  for (const permission of [
    "holidays.manage",
    "leave.review",
    "leaveTypes.manage",
    "departments.manage",
    "balances.manage",
  ]) {
    assert.ok(hasPermission(manager, permission));
    assert.equal(hasPermission(employee, permission), false);
  }
  for (const permission of [
    "employees.create",
    "employees.modify",
    "roles.assign",
    "settings.manage",
    "audit.view",
  ]) {
    assert.ok(hasPermission(admin, permission));
    assert.equal(hasPermission(manager, permission), false);
  }
  assert.equal(
    hasPermission({ ...admin, active: false }, "holidays.manage"),
    false,
  );
  assert.ok(navigationFor(employee).some(([path]) => path === "holidays"));
  assert.equal(
    navigationFor(employee).some(([path]) => path === "requests"),
    false,
  );
});
test("higher rank, same organization, active accounts and distinct users are all required", () => {
  assert.ok(canReviewLeave(manager, employee));
  assert.ok(canReviewLeave(admin, manager));
  for (const [actor, requester] of [
    [manager, manager],
    [manager, { ...manager, uid: "peer" }],
    [manager, admin],
    [admin, { ...admin, uid: "peer" }],
    [manager, { ...employee, organizationId: "b" }],
    [{ ...manager, active: false }, employee],
  ])
    assert.equal(canReviewLeave(actor, requester), false);
  assert.equal(canReviewLeave({ uid: "m", role: "manager" }, { uid: "e", role: "employee" }), false);
  assert.equal(canReviewLeave(manager, { ...employee, role: "unknown" }), false);
  assert.equal(canManageBalance(manager, undefined), false);
  assert.equal(canManageBalance(manager, manager), false);
  assert.equal(canManageBalance(manager, admin), false);
  assert.ok(canManageBalance(manager, employee));
});
test("password policy, confirmation, and patch whitelist reject unsafe inputs", () => {
  for (const password of [
    "short",
    "abcdefgh",
    "ABCDEFGH1!",
    "Abcdefgh!",
    "Abcdefgh1",
    "Ab1!",
    "Abcdefg1 ",
  ])
    assert.equal(passwordSchema.safeParse(password).success, false);
  const valid = {
    name: "Employee",
    email: "employee@example.invalid",
    password: "Unique-Test-1!",
    confirmPassword: "Unique-Test-1!",
    role: "manager",
  };
  assert.ok(employeeSchema.safeParse(valid).success);
  assert.equal(
    employeeSchema.safeParse({ ...valid, confirmPassword: "other" }).success,
    false,
  );
  assert.equal(
    employeeSchema.safeParse({ ...valid, role: "hr" }).success,
    false,
  );
  assert.equal(
    employeePatch.safeParse({ password: valid.password }).success,
    false,
  );
});
test("holidays and weekends are excluded once; optional and other-department holidays remain chargeable", () => {
  const holiday = {
    date: "2027-01-06",
    name: "Company day",
    category: "company",
    scope: "organization",
    active: true,
  };
  const impact = leaveImpact(
    "2027-01-04",
    "2027-01-10",
    [1, 2, 3, 4, 5],
    [
      holiday,
      { ...holiday, date: "2027-01-09" },
      { ...holiday, date: "2027-01-05", category: "optional" },
      {
        ...holiday,
        date: "2027-01-07",
        scope: "departments",
        departmentIds: ["other"],
      },
    ],
    employee,
  );
  assert.equal(impact.days, 4);
  assert.equal(impact.nonWorkingDates.length, 2);
  assert.equal(impact.calendarDays, 7);
  assert.throws(() =>
    leaveImpact(
      holiday.date,
      holiday.date,
      [0, 1, 2, 3, 4, 5, 6],
      [holiday],
      employee,
    ),
  );
  assert.throws(() =>
    leaveImpact(
      holiday.date,
      holiday.date,
      [0, 1, 2, 3, 4, 5, 6],
      [{ ...holiday, scope: "calendar", calendarId: "c" }],
      { ...employee, workCalendarId: "c" },
    ),
  );
});
test("holiday scope validation requires departments and calendar identifiers", () => {
  for (const value of [{ scope: "departments" }, { scope: "calendar" }])
    assert.equal(
      holidaySchema.safeParse({ name: "Holiday", date: "2027-01-01", ...value })
        .success,
      false,
    );
});
test("self-service password changes reauthenticate before updating and reject invalid requests before SDK calls", async () => {
  const user = {
      email: "employee@example.invalid",
      providerData: [{ providerId: "password" }],
    },
    calls = [];
  const sdk = {
    EmailAuthProvider: {
      credential: (email, password) => ({ email, password }),
    },
    reauthenticateWithCredential: async (u, c) => {
      calls.push("reauthenticate");
      assert.equal(c.password, "Old-Password-1!");
    },
    updatePassword: async () => calls.push("update"),
  };
  const values = {
    currentPassword: "Old-Password-1!",
    newPassword: "New-Password-2!",
    confirmPassword: "New-Password-2!",
  };
  await changeOwnPassword(user, values, sdk);
  assert.deepEqual(calls, ["reauthenticate", "update"]);
  await assert.rejects(
    changeOwnPassword(user, { ...values, confirmPassword: "mismatch" }, sdk),
  );
  await assert.rejects(
    changeOwnPassword(
      user,
      {
        ...values,
        newPassword: values.currentPassword,
        confirmPassword: values.currentPassword,
      },
      sdk,
    ),
  );
  await assert.rejects(
    changeOwnPassword({ ...user, providerData: [] }, values, sdk),
    { code: "auth/operation-not-allowed" },
  );
  await assert.rejects(changeOwnPassword(null, values, sdk), {
    code: "auth/user-token-expired",
  });
  calls.length = 0;
  await assert.rejects(
    changeOwnPassword(user, values, {
      ...sdk,
      reauthenticateWithCredential: async () => {
        throw Object.assign(new Error(), { code: "auth/invalid-credential" });
      },
    }),
  );
  assert.deepEqual(calls, []);
});
