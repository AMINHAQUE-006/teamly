import "server-only";
import { currentActor } from "./authorization.mjs";
import { createHash } from "node:crypto";
import { adminAuth } from "../firebase/server.js";
import { employeeSchema, employeePatch } from "../lib/validation/schemas.js";
import {
  requirePermission,
  hasPermission,
  canManageUser,
} from "../lib/rbac.mjs";
import { assert } from "../lib/domain.mjs";
import { get, id, list, now, requireAdmin } from "../lib/api/server.js";

export async function validateDepartment(actor, departmentId) {
  if (departmentId)
    assert(
      (await get(actor.org.collection("departments"), departmentId)).active,
      400,
      "VALIDATION_ERROR",
      "Assign an active department.",
    );
}
async function validateWorkCalendar(actor, calendarId) {
  if (calendarId)
    assert(
      (await get(actor.org.collection("workCalendars"), calendarId)).active,
      400,
      "VALIDATION_ERROR",
      "Assign an active work calendar.",
    );
}
export async function createEmployee(actor, values, dependencies = {}) {
  requireAdmin(await currentActor(actor));
  values = employeeSchema.parse(values);
  const {
    password,
    confirmPassword: _confirmation,
    ...employeeValues
  } = values;
  await validateDepartment(actor, values.departmentId);
  await validateWorkCalendar(actor, values.workCalendarId);
  // Stable ID and a disabled account make retries safe without adopting existing accounts.
  const email = values.email.toLowerCase();
  const uid = `t_${createHash("sha256")
    .update(actor.organizationId + ":" + email)
    .digest("hex")
    .slice(0, 48)}`;
  const auth = dependencies.auth || adminAuth();
  try {
    await auth.createUser({
      uid,
      email,
      displayName: values.name,
      password,
      disabled: true,
    });
  } catch (error) {
    if (error.code !== "auth/uid-already-exists") throw error;
    const existing = await auth.getUser(uid);
    assert(
      existing.email === email &&
        (existing.customClaims?.teamlyOrganizationId === actor.organizationId ||
          existing.disabled),
      409,
      "CONFLICT",
      "Account requires operator review.",
    );
  }
  const ref = actor.org.collection("employees").doc(uid);
  const previous = await ref.get();
  assert(
    !previous.exists || previous.data().provisioningPending,
    409,
    "CONFLICT",
    "Employee account already exists.",
  );
  await actor.db.runTransaction(async (tx) => {
    requireAdmin(await currentActor(actor, tx));
    const [employee, membership, org, department] = await Promise.all([
      tx.get(ref),
      tx.get(actor.db.collection("users").doc(uid)),
      tx.get(actor.org),
      values.departmentId
        ? tx.get(actor.org.collection("departments").doc(values.departmentId))
        : null,
    ]);
    assert(
      !membership.exists ||
        membership.data().organizationId === actor.organizationId,
      409,
      "CONFLICT",
      "Account already has another membership.",
    );
    assert(
      !values.departmentId || department?.data()?.active,
      409,
      "CONFLICT",
      "Department is no longer active.",
    );
    if (!employee.exists) {
      tx.create(ref, {
        ...employeeValues,
        email,
        uid,
        createdAt: now(),
        updatedAt: now(),
        revision: 0,
        provisioningPending: true,
      });
      tx.set(actor.db.collection("users").doc(uid), {
        organizationId: actor.organizationId,
      });
      tx.update(actor.org, { revision: (org.data().revision || 0) + 1 });
      // Coordinate department archival with employee assignments.
      if (department)
        tx.update(department.ref, {
          revision: (department.data().revision || 0) + 1,
        });
    }
  });
  const saved = await get(actor.org.collection("employees"), uid);
  await auth.setCustomUserClaims(uid, {
    teamlyOrganizationId: actor.organizationId,
  });
  await auth.updateUser(uid, {
    disabled: !saved.active,
    displayName: saved.name,
  });
  await ref.update({ provisioningPending: false });
  return get(actor.org.collection("employees"), uid);
}
export async function updateEmployee(actor, uid, patch) {
  requireAdmin(actor);
  patch = employeePatch.parse(patch);
  id(uid);
  await validateDepartment(actor, patch.departmentId);
  await validateWorkCalendar(actor, patch.workCalendarId);
  if (patch.role) requirePermission(actor, "roles.assign");
  const ref = actor.org.collection("employees").doc(uid);
  await actor.db.runTransaction(async (tx) => {
    const trusted = await currentActor(actor, tx);
    requireAdmin(trusted);
    const [snap, org, dept] = await Promise.all([
      tx.get(ref),
      tx.get(actor.org),
      patch.departmentId
        ? tx.get(actor.org.collection("departments").doc(patch.departmentId))
        : null,
    ]);
    assert(snap.exists, 404, "NOT_FOUND", "Employee not found.");
    assert(
      canManageUser(trusted, snap.data()),
      403,
      "FORBIDDEN",
      "You cannot manage this account.",
    );
    assert(
      !patch.departmentId || dept?.data()?.active,
      409,
      "CONFLICT",
      "Department is no longer active.",
    );
    if (uid === org.data().primaryAdminUid || uid === actor.uid) {
      assert(
        patch.active !== false && (!patch.role || patch.role === "admin"),
        409,
        "PRIMARY_ADMIN",
        "The primary administrator and your own administrator access are protected.",
      );
    }
    tx.update(ref, {
      ...patch,
      updatedAt: now(),
      revision: (snap.data().revision || 0) + 1,
    });
    tx.update(actor.org, { revision: (org.data().revision || 0) + 1 });
    if (dept)
      tx.update(dept.ref, { revision: (dept.data().revision || 0) + 1 });
  });
  await adminAuth().updateUser(uid, {
    ...(patch.active !== undefined && { disabled: !patch.active }),
    ...(patch.name && { displayName: patch.name }),
  });
  if (patch.active === false) await adminAuth().revokeRefreshTokens(uid);
  return get(actor.org.collection("employees"), uid);
}
export async function saveDepartment(actor, value, values, archive = false) {
  requirePermission(actor, "departments.manage");
  const ref = value
    ? actor.org.collection("departments").doc(id(value))
    : actor.org.collection("departments").doc();
  await actor.db.runTransaction(async (tx) => {
    requirePermission(await currentActor(actor, tx), "departments.manage");
    const snap = await tx.get(ref);
    const employees = await tx.get(
      actor.org.collection("employees").where("departmentId", "==", ref.id),
    );
    if (value) assert(snap.exists, 404, "NOT_FOUND", "Department not found.");
    if (archive || values.active === false)
      assert(
        !employees.docs.some((e) => e.data().active),
        409,
        "DEPARTMENT_IN_USE",
        "Reassign or deactivate department employees first.",
      );
    tx.set(ref, {
      ...(snap.data() || {}),
      ...values,
      ...(archive && { active: false }),
      revision: (snap.data()?.revision || 0) + 1,
      updatedAt: now(),
    });
  });
  return get(actor.org.collection("departments"), ref.id);
}
export const publicEmployees = async (actor) =>
  (await list(actor.org.collection("employees"))).map((e) =>
    hasPermission(actor, "employees.modify")
      ? e
      : {
          id: e.id,
          name: e.name,
          departmentId: e.departmentId,
          active: e.active,
          designation: e.designation,
          role: e.role,
          uid: e.uid,
          organizationId: e.organizationId,
        },
  );
