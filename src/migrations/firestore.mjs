import "server-only";
import { createHash } from "node:crypto";
import { modelsFor } from "../models/index.mjs";
import { assert } from "../lib/domain.mjs";

export const scopedCollections = ["employees", "departments", "leaveTypes", "leaveRequests", "leaveBalances", "holidays", "workCalendars", "notifications", "files", "fileCleanup", "auditLogs"];
export function normalizeSource(value) {
  if (value === undefined) throw new Error("Unsupported undefined source value.");
  if (value === null || ["string", "number", "boolean"].includes(typeof value)) return value;
  if (typeof value.toDate === "function") return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(normalizeSource);
  if (Object.getPrototypeOf(value) !== Object.prototype) throw new Error("Unsupported source value; operator mapping is required.");
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalizeSource(v)]));
}
const canonical = (v) => {
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonical(v[k])]));
  return v;
};
export const digest = (v) => createHash("sha256").update(JSON.stringify(canonical(v))).digest("hex");
export async function normalizeRecord(models, organizationId, collection, id, data) {
  assert(/^[A-Za-z0-9_-]{1,128}$/.test(id), 400, "INVALID_SOURCE_ID", "Invalid source ID.");
  const global = ["organizations", "memberships", "users"].includes(collection);
  assert(collection !== "organizations" || id === organizationId, 409, "SOURCE_OWNERSHIP", "Organization ID mismatch.");
  assert(!data.organizationId || data.organizationId === organizationId, 409, "SOURCE_OWNERSHIP", "Source organization mismatch.");
  const value = { ...normalizeSource(data), _id: global ? id : `${organizationId}:${id}`, recordId: id,
    ...(!global && { organizationId }),
    ...(["memberships", "users"].includes(collection) && { firebaseUid: id }),
  };
  const model = new models[collection](value);
  await model.validate();
  return model.toObject();
}
export function inspectReferences(records) {
  const by = (collection) => new Map(records.filter((r) => r.collection === collection).map((r) => [r.id, r.data]));
  const employees = by("employees"), departments = by("departments"), types = by("leaveTypes"), requests = by("leaveRequests"), balances = by("leaveBalances"), memberships = by("memberships"), files = by("files");
  const problems = [];
  const issue = (collection, id, message) => problems.push({ collection, id, message });
  for (const [id, e] of employees) {
    if (!e.demo && !memberships.has(id)) issue("employees", id, "Firebase membership mapping is missing.");
    if (e.uid !== id) issue("employees", id, "Firebase UID mapping differs from employee ID.");
    if (e.departmentId && !departments.has(e.departmentId)) issue("employees", id, "Department is missing.");
  }
  for (const [id] of memberships) if (!employees.has(id)) issue("memberships", id, "Employee is missing.");
  for (const r of records.filter((r) => r.collection === "organizations")) {
    const admin = employees.get(r.data.primaryAdminUid);
    if (!admin?.active || admin.role !== "admin" || !memberships.has(r.data.primaryAdminUid)) issue(r.collection, r.id, "Primary administrator mapping is incomplete.");
  }
  for (const [id, r] of requests) {
    if (!employees.has(r.employeeId) || !types.has(r.leaveTypeCode)) issue("leaveRequests", id, "Employee or leave type is missing.");
    if (r.reserved && ![...balances.values()].some((b) => b.employeeId === r.employeeId && b.year === r.year && b.leaves.some((l) => l.leaveTypeCode === r.leaveTypeCode))) issue("leaveRequests", id, "Reserved balance entry is missing.");
  }
  for (const [id, b] of balances) {
    if (!employees.has(b.employeeId)) issue("leaveBalances", id, "Employee is missing.");
    for (const e of b.leaves) {
      if (!types.has(e.leaveTypeCode)) issue("leaveBalances", id, "Leave type is missing.");
      const reserved = [...requests.values()].filter((r) => r.employeeId === b.employeeId && r.year === b.year && r.leaveTypeCode === e.leaveTypeCode && r.reserved).reduce((n, r) => n + r.days, 0);
      if (e.allocated - e.balance < reserved) issue("leaveBalances", id, "Allocation does not cover reservations.");
    }
  }
  for (const [id, f] of files) {
    if (!employees.has(f.ownerId)) issue("files", id, "File owner is missing.");
    if (f.requestId && (!requests.has(f.requestId) || requests.get(f.requestId).employeeId !== f.ownerId)) issue("files", id, "Request ownership is invalid.");
  }
  for (const r of records.filter((r) => ["employees", "organizations", "leaveRequests"].includes(r.collection))) {
    for (const pointer of [r.data.profileFileId, r.data.logoFileId, ...Object.keys(r.data.documentFiles || {}), ...Object.keys(r.data.attachmentFiles || {})].filter(Boolean)) {
      const file = files.get(pointer);
      if (!file) issue(r.collection, r.id, "Associated file metadata is missing.");
      else if ((r.collection === "employees" && file.ownerId !== r.id) ||
        (r.collection === "leaveRequests" && (file.ownerId !== r.data.employeeId || file.requestId !== r.id)) ||
        (r.collection === "organizations" && file.purpose !== "branding")) issue(r.collection, r.id, "Associated file ownership is invalid.");
    }
  }
  return problems;
}
export async function planMigration(connection, organizationId, records) {
  const models = modelsFor(connection), plan = [], issues = inspectReferences(records);
  for (const source of records) {
    try {
      const record = await normalizeRecord(models, organizationId, source.collection, source.id, source.data);
      const existing = await models[source.collection].findById(record._id).lean();
      const state = !existing ? "missing" : digest(existing) === digest(record) ? "matched" : "conflict";
      plan.push({ ...source, record, state, hash: digest(record) });
      if (state === "conflict") issues.push({ collection: source.collection, id: source.id, message: "Target differs; no overwrite is permitted." });
    } catch (error) {
      issues.push({ collection: source.collection, id: source.id, message: error.name === "ValidationError" || error.name === "StrictModeError" ? "Source fails target schema validation; review field mapping." : "Source mapping failed; review ownership and data types." });
    }
  }
  return { plan, issues };
}
export async function applyMigration(connection, organizationId, planned) {
  assert(!planned.issues.length, 409, "MIGRATION_CONFLICT", "Preflight failed. No records were written.");
  const models = modelsFor(connection);
  // Small resumable batches. Every insert is conditional, and no target record is replaced.
  for (let offset = 0; offset < planned.plan.length; offset += 100) {
    const session = await connection.startSession();
    try {
      await session.withTransaction(async () => {
        for (const item of planned.plan.slice(offset, offset + 100)) {
          const existing = await models[item.collection].findById(item.record._id).session(session).lean();
          assert(!existing || digest(existing) === item.hash, 409, "MIGRATION_CONFLICT", "Target changed since preflight. Stop and reconcile.");
          if (!existing) await models[item.collection].create([item.record], { session });
        }
      }, { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" }, readPreference: "primary" });
    } finally { await session.endSession(); }
  }
}

export async function reconcileExtras(connection, organizationId, planned) {
  const models = modelsFor(connection), extras = {};
  for (const name of ["organizations", "memberships", ...scopedCollections]) {
    if (name === "auditLogs") continue;
    const ids = planned.plan.filter((p) => p.collection === name).map((p) => p.record._id);
    extras[name] = await models[name].countDocuments({ $and: [
      name === "organizations" ? { _id: organizationId } : { organizationId },
      { _id: { $nin: ids } },
    ] });
  }
  return extras;
}
