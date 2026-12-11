import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { modelsFor } from "../src/models/index.mjs";
import { normalizeSource, normalizeRecord, inspectReferences, digest } from "../src/migrations/firestore.mjs";
import { mongoConfig } from "../src/lib/db/config.mjs";
const connection = mongoose.createConnection();
const models = modelsFor(connection);
test("MongoDB target configuration is validated without exposing its URI", () => {
  assert.throws(() => mongoConfig({}));
  assert.throws(() => mongoConfig({ MONGODB_URI: "https://invalid" }));
  assert.throws(() => mongoConfig({ MONGODB_URI: "mongodb://localhost", MONGODB_DB_NAME: "bad/name" }));
  assert.equal(mongoConfig({ MONGODB_URI: "mongodb://localhost" }).databaseName, "teamly");
});
test("all fourteen models are registered once with scoped unique indexes", () => {
  assert.equal(Object.keys(models).length, 14);
  assert.equal(modelsFor(connection).employees, models.employees);
  for (const [name, model] of Object.entries(models)) {
    if (["organizations", "users"].includes(name)) continue;
    assert.ok(model.schema.indexes().some(([fields, opts]) => fields.organizationId === 1 && fields.recordId === 1 && opts.unique));
  }
  assert.ok(models.leaveBalances.schema.indexes().some(([f, o]) => f.organizationId && f.employeeId && f.year && o.unique));
});
test("balance schema rejects negative, duplicate, fractional and excessive balances", async () => {
  const base = { _id: "org:u_2099", recordId: "u_2099", organizationId: "org", employeeId: "u", year: 2099 };
  for (const leaves of [
    [{ leaveTypeCode: "PL", allocated: 5, balance: 6 }],
    [{ leaveTypeCode: "PL", allocated: 5, balance: -1 }],
    [{ leaveTypeCode: "PL", allocated: 5, balance: 1.5 }],
    [{ leaveTypeCode: "PL", allocated: 5, balance: 1 }, { leaveTypeCode: "PL", allocated: 5, balance: 1 }],
  ]) await assert.rejects(new models.leaveBalances({ ...base, leaves }).validate());
});
test("migration preserves IDs, charge snapshots and timestamp values; unknown fields fail closed", async () => {
  const data = { employeeId: "u", year: 2099, leaves: [{ leaveTypeCode: "PL", allocated: 4, balance: 2 }] };
  const mapped = await normalizeRecord(models, "org", "leaveBalances", "u_2099", data);
  assert.equal(mapped._id, "org:u_2099");
  assert.equal(mapped.leaves[0].balance, 2);
  await assert.rejects(normalizeRecord(models, "org", "leaveBalances", "u_2099", { ...data, organizationId: "foreign" }));
  await assert.rejects(normalizeRecord(models, "org", "leaveBalances", "u_2099", { ...data, surprise: true }));
  assert.equal(normalizeSource({ toDate: () => new Date("2026-01-01Z") }), "2026-01-01T00:00:00.000Z");
  assert.throws(() => normalizeSource(Buffer.from("binary")));
  assert.equal(digest({ b: 1, a: 2 }), digest({ a: 2, b: 1 }));
});
test("reconciliation detects dangling references and uncovered reservations", () => {
  const rows = [
    { collection: "employees", id: "u", data: { uid: "u", departmentId: "missing" } },
    { collection: "leaveTypes", id: "PL", data: {} },
    { collection: "leaveBalances", id: "u_2099", data: { employeeId: "u", year: 2099, leaves: [{ leaveTypeCode: "PL", allocated: 4, balance: 4 }] } },
    { collection: "leaveRequests", id: "r", data: { employeeId: "u", year: 2099, leaveTypeCode: "PL", days: 2, reserved: true } },
    { collection: "files", id: "f", data: { ownerId: "foreign", requestId: "r" } },
  ];
  const problems = inspectReferences(rows);
  assert.ok(problems.some((p) => p.message.includes("Department")));
  assert.ok(problems.some((p) => p.message.includes("reservations")));
  assert.ok(problems.some((p) => p.message.includes("ownership")));
});

test("migration rejects file parent pointers assigned to a different owner", () => {
  const problems = inspectReferences([
    { collection: "employees", id: "owner", data: { uid: "owner", demo: true, profileFileId: "file" } },
    { collection: "employees", id: "other", data: { uid: "other", demo: true } },
    { collection: "files", id: "file", data: { ownerId: "other", purpose: "profile" } },
  ]);
  assert.ok(problems.some((p) => p.message === "Associated file ownership is invalid."));
});
