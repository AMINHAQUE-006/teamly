import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { connectMongo, closeMongo } from "../src/lib/db/connection.mjs";
import { ensureIndexes } from "../src/models/index.mjs";
import { createDatabase } from "../src/repositories/database.mjs";
import { initializeAdministrator } from "../src/services/administrator.mjs";
import { authenticateIdentity } from "../src/services/authentication.mjs";
import { submitLeave, actOnLeave, initializeBalance, adjustBalance } from "../src/services/leave.service.js";
import { planMigration, applyMigration, reconcileExtras } from "../src/migrations/firestore.mjs";
import { createStorageService } from "../src/services/storage.core.mjs";
import { mongoStorage } from "../src/lib/storage/mongodb.mjs";

test("MongoDB foundation integration (isolated replica set, never configured Atlas)", { timeout: 300000 }, async (t) => {
  const replica = await MongoMemoryReplSet.create({ binary: { downloadDir: resolve(".tool-cache/mongodb-binaries") }, instanceOpts: [{ launchTimeout: 60000 }], replSet: { count: 1, storageEngine: "wiredTiger" } });
  process.env.MONGODB_URI = replica.getUri();
  process.env.MONGODB_DB_NAME = "teamly_foundation_test";
  let connection;
  try {
    await t.test("connection reuse, database ping, and GridFS share one pool", async () => {
      const connections = await Promise.all(Array.from({ length: 12 }, () => connectMongo()));
      connection = connections[0];
      assert.ok(connections.every((c) => c === connection));
      assert.equal((await connection.db.command({ ping: 1 })).ok, 1);
      assert.equal((await mongoStorage()).db, connection.db);
      await ensureIndexes(connection);
    });
    const db = createDatabase(connection, "integration");
    let serial = 0;
    async function fixture(quota = 5) {
      const orgId = `org${++serial}`, uid = `${orgId}_employee`, adminUid = `${orgId}_admin`;
      const org = db.collection("organizations").doc(orgId);
      await db.runTransaction(async (tx) => {
        tx.create(org, { product: "Teamly", name: "Test", primaryAdminUid: adminUid, timeZone: "Asia/Kolkata", workingDays: [0, 1, 2, 3, 4, 5, 6] });
        for (const [id, role] of [[uid, "employee"], [adminUid, "admin"]]) {
          tx.create(org.collection("employees").doc(id), { uid: id, name: role, email: `${id}@example.invalid`, active: true, role });
          tx.create(db.collection("users").doc(id), { organizationId: orgId });
        }
        tx.create(org.collection("leaveTypes").doc("PL"), { code: "PL", name: "Paid", paid: true, active: true, yearlyQuota: quota });
        tx.create(org.collection("leaveTypes").doc("LWP"), { code: "LWP", name: "Unpaid", paid: false, active: true, yearlyQuota: 0 });
      });
      const actor = { db, org, organizationId: orgId, uid, role: "employee", name: "Employee" };
      const admin = { ...actor, uid: adminUid, role: "admin", name: "Administrator" };
      await initializeBalance(admin, uid, 2099);
      return { actor, admin, org, uid, orgId };
    }
    const leave = (start = "2099-06-10", end = start, code = "PL") => ({ leaveTypeCode: code, leaveStartDate: start, leaveEndDate: end, reason: "Integration leave request" });
    const balance = async (f) => (await f.org.collection("leaveBalances").doc(`${f.uid}_2099`).get()).data().leaves[0];
    await t.test("organization isolation and cross-organization write rejection", async () => {
      const a = await fixture(), b = await fixture();
      await a.org.collection("departments").doc("same").create({ name: "Only A", active: true });
      await b.org.collection("departments").doc("same").create({ name: "Only B", active: true });
      assert.equal((await a.org.collection("departments").doc("same").get()).data().name, "Only A");
      assert.equal((await b.org.collection("departments").get()).size, 1);
      await assert.rejects(a.org.collection("departments").doc("bad").create({ name: "X", organizationId: b.orgId }), { code: "ORGANIZATION_MISMATCH" });
      assert.throws(() => a.org.collection("departments").where("organizationId", "==", b.orgId));
      assert.throws(() => db.collection("employees"));
      await assert.rejects(db.collection("users").doc(a.uid).set({ organizationId: b.orgId }), { code: "CONFLICT" });
    });
    await t.test("authentication verifies revocation and uses Mongo membership and employee authorization", async () => {
      const f = await fixture();
      const request = new Request("http://localhost/api/v1/me", { headers: { authorization: "Bearer token" } });
      const deps = { auth: { async verifyIdToken(token, revoked) { assert.equal(token, "token"); assert.equal(revoked, true); return { uid: f.uid, role: "admin", teamlyOrganizationId: "forged" }; } }, getDatabase: async () => db };
      const actor = await authenticateIdentity(request, deps);
      assert.equal(actor.role, "employee"); assert.equal(actor.organizationId, f.orgId);
      await assert.rejects(authenticateIdentity(new Request("http://localhost"), deps), { status: 401 });
      await assert.rejects(authenticateIdentity(request, { ...deps, auth: { verifyIdToken: async () => { throw Object.assign(new Error(), { code: "auth/id-token-revoked" }); } } }), { status: 401 });
      await f.org.collection("employees").doc(f.uid).update({ active: false });
      await assert.rejects(authenticateIdentity(request, deps), { status: 403 });
    });
    await t.test("administrator bootstrap is repeatable, preserves passwords, and refuses ownership changes", async () => {
      const orgId = `bootstrap${++serial}`, org = db.collection("organizations").doc(orgId), accounts = new Map(), passwords = [];
      const auth = {
        async getUserByEmail(email) { if (!accounts.has(email)) throw Object.assign(new Error(), { code: "auth/user-not-found" }); return accounts.get(email); },
        async createUser(data) { passwords.push(data.password); const u = { ...data, uid: "bootstrap_admin" }; accounts.set(data.email, u); return u; },
        async setCustomUserClaims(uid, claims) { [...accounts.values()].find((u) => u.uid === uid).customClaims = claims; },
        async updateUser(uid, patch) { assert.equal(patch.password, undefined); },
      };
      const target = { db, org, orgId, auth }, env = { TEAMLY_ADMIN_EMAIL: "admin@example.invalid", TEAMLY_ADMIN_NAME: "Admin", TEAMLY_ADMIN_PASSWORD: "initial-password-123" };
      await initializeAdministrator(target, env);
      await initializeAdministrator(target, { ...env, TEAMLY_ADMIN_PASSWORD: "different-password-123" });
      await initializeAdministrator(target, { ...env, TEAMLY_ADMIN_PASSWORD: "" });
      assert.deepEqual(passwords, [env.TEAMLY_ADMIN_PASSWORD]);
      assert.equal((await db.models.users.findById("bootstrap_admin").lean()).firebaseUid, "bootstrap_admin");
      await assert.rejects(initializeAdministrator(target, { ...env, TEAMLY_ADMIN_EMAIL: "other@example.invalid" }), /Primary administrator differs/);
      await assert.rejects(org.update({ primaryAdminUid: "other" }), { code: "PRIMARY_ADMIN" });
      assert.equal((await org.get()).data().primaryAdminUid, "bootstrap_admin");
    });
    await t.test("concurrent paid requests cannot overspend a balance", async () => {
      const f = await fixture(2);
      const results = await Promise.allSettled([submitLeave(f.actor, leave("2099-06-10", "2099-06-11")), submitLeave(f.actor, leave("2099-06-20", "2099-06-21"))]);
      assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal((await balance(f)).balance, 0);
      assert.equal((await f.org.collection("leaveRequests").get()).size, 1);
    });
    await t.test("concurrent unpaid overlapping requests are serialized through the employee revision", async () => {
      const f = await fixture();
      const results = await Promise.allSettled([submitLeave(f.actor, leave("2099-06-10", "2099-06-11", "LWP")), submitLeave(f.actor, leave("2099-06-11", "2099-06-12", "LWP"))]);
      assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal((await balance(f)).balance, 5);
    });
    await t.test("concurrent decisions and refunds preserve reservation integrity", async () => {
      const f = await fixture();
      const request = await submitLeave(f.actor, leave());
      const decisions = await Promise.allSettled([actOnLeave(f.admin, request.id, "approve", ""), actOnLeave(f.admin, request.id, "reject", "Declined")]);
      assert.equal(decisions.filter((r) => r.status === "fulfilled").length, 1);
      const saved = (await f.org.collection("leaveRequests").doc(request.id).get()).data();
      assert.equal((await balance(f)).balance, saved.status === "APPROVED" ? 4 : 5);
      if (saved.status === "APPROVED") {
        const cancels = await Promise.allSettled([actOnLeave(f.actor, request.id, "cancel", ""), actOnLeave(f.actor, request.id, "cancel", "")]);
        assert.equal(cancels.filter((r) => r.status === "fulfilled").length, 1);
      } else await assert.rejects(actOnLeave(f.admin, request.id, "reject", "Again"));
      assert.equal((await balance(f)).balance, 5);
      assert.ok(await db.models.auditLogs.countDocuments({ organizationId: f.orgId, resource: "leaveRequests" }));
    });
    await t.test("initialization and balance adjustments cannot erase reservations", async () => {
      const f = await fixture();
      await submitLeave(f.actor, leave());
      await initializeBalance(f.admin, f.uid, 2099);
      assert.equal((await balance(f)).balance, 4);
      await assert.rejects(adjustBalance(f.admin, `${f.uid}_2099`, { leaves: [{ leaveTypeCode: "PL", allocated: 5, balance: 5 }] }), { code: "RESERVED_BALANCE" });
      const attempts = await Promise.allSettled([submitLeave(f.actor, leave("2099-06-20")), adjustBalance(f.admin, `${f.uid}_2099`, { leaves: [{ leaveTypeCode: "PL", allocated: 1, balance: 0 }] })]);
      const b = await balance(f);
      const reserved = (await f.org.collection("leaveRequests").get()).docs.filter((d) => d.data().reserved).reduce((n, d) => n + d.data().days, 0);
      assert.ok(b.allocated - b.balance >= reserved);
      assert.ok(attempts.some((r) => r.status === "fulfilled"));
    });
    await t.test("failed transactions roll back all records and audit entries", async () => {
      const f = await fixture(), before = await db.models.auditLogs.countDocuments({ organizationId: f.orgId });
      await assert.rejects(db.runTransaction(async (tx) => {
        tx.create(f.org.collection("departments").doc("rollback"), { name: "Rollback" });
        tx.create(f.org.collection("leaveBalances").doc("bad"), { employeeId: f.uid, year: 2099, leaves: [{ leaveTypeCode: "PL", allocated: 1, balance: 9 }] });
      }));
      assert.equal((await f.org.collection("departments").doc("rollback").get()).exists, false);
      assert.equal(await db.models.auditLogs.countDocuments({ organizationId: f.orgId }), before);
    });
    await t.test("migration preflight never creates collections in an empty target database", async () => {
      const empty = connection.useDb("teamly_empty_migration_test", { useCache: true });
      const before = await empty.db.listCollections().toArray();
      const planned = await planMigration(empty, "dryrun", [{ collection: "departments", id: "d", data: { name: "Dry run" } }]);
      assert.equal(planned.issues.length, 0);
      assert.deepEqual(await empty.db.listCollections().toArray(), before);
    });
    await t.test("migration dry-run is read-only, apply is idempotent, reconciliation detects conflicts", async () => {
      const orgId = "migration", rows = [
        { collection: "departments", id: "engineering", data: { name: "Engineering", active: true } },
        { collection: "leaveTypes", id: "PL", data: { code: "PL", name: "Paid", paid: true, active: true, yearlyQuota: 5 } },
      ];
      let planned = await planMigration(connection, orgId, rows);
      assert.equal(planned.issues.length, 0);
      const extras = await reconcileExtras(connection, orgId, planned);
      assert.ok(Object.values(extras).every((n) => n === 0), "Other organizations must not count as extras");
      assert.equal(await db.models.departments.countDocuments({ organizationId: orgId }), 0);
      await applyMigration(connection, orgId, planned);
      planned = await planMigration(connection, orgId, rows);
      assert.ok(planned.plan.every((p) => p.state === "matched"));
      await applyMigration(connection, orgId, planned);
      assert.equal(await db.models.departments.countDocuments({ organizationId: orgId }), 1);
      rows[0].data.name = "Changed source";
      planned = await planMigration(connection, orgId, rows);
      assert.equal(planned.plan[0].state, "conflict");
      await assert.rejects(applyMigration(connection, orgId, planned), { code: "MIGRATION_CONFLICT" });
    });
    await t.test("GridFS writes metadata and parent references in MongoDB, streams and cleans private files", async () => {
      const f = await fixture(), service = createStorageService(mongoStorage);
      const form = new FormData(); form.set("purpose", "documents"); form.set("file", new File(["%PDF-1.4\nTest\n%%EOF\n"], "test.pdf", { type: "application/pdf" }));
      const file = await service.uploadFile(f.actor, form);
      assert.equal((await f.org.collection("files").doc(file.id).get()).data().state, "ready");
      assert.ok((await f.org.collection("employees").doc(f.uid).get()).data().documentFiles[file.id]);
      assert.match(await (await service.readFile(f.actor, file.id)).text(), /Test/);
      const foreign = await fixture();
      await assert.rejects(service.readFile(foreign.actor, file.id));
      await service.deleteFile(f.actor, file.id);
      assert.equal((await f.org.collection("files").doc(file.id).get()).exists, false);
      assert.equal((await f.org.collection("fileCleanup").get()).size, 0);
    });
    await t.test("failed connection clears its cache and subsequent connection retries succeed", async () => {
      await closeMongo();
      process.env.MONGODB_URI = "mongodb://127.0.0.1:1";
      await assert.rejects(connectMongo(), { code: "DATABASE_UNAVAILABLE" });
      process.env.MONGODB_URI = replica.getUri();
      const retry = await connectMongo();
      assert.equal((await retry.db.command({ ping: 1 })).ok, 1);
    });
  } finally { await closeMongo(); await replica.stop(); }
});
