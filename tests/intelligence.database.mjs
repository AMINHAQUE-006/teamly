import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { connectMongo, closeMongo } from "../src/lib/db/connection.mjs";
import { createDatabase } from "../src/repositories/database.mjs";
import { ensureIndexes } from "../src/models/index.mjs";
import { executeQuery } from "../src/features/intelligence/services/query-executor.js";
import { createIntelligenceService } from "../src/features/intelligence/services/intelligence.service.js";
import { enforceRateLimit } from "../src/features/intelligence/lib/rate-limit.mjs";
import { resolveDates } from "../src/features/intelligence/lib/date-resolver.mjs";
import { createQueryHandler } from "../src/features/intelligence/services/route-handler.js";
const plan = (domain, operation = "list", filters = {}, limit = 20) => ({
  domain,
  operation,
  filters: {
    status: null,
    active: null,
    employeeRef: null,
    departmentRefs: [],
    leaveTypeRef: null,
    category: null,
    scope: "review",
    dateRange: "ALL",
    from: null,
    to: null,
    year: null,
    ...filters,
  },
  limit,
});
const now = new Date("2099-06-11T00:00:00Z");
const context = (value) => resolveDates(value.filters, "UTC", now);
test(
  "Intelligence uses disposable MongoDB for authorized queries and persistent limits",
  { timeout: 180000 },
  async (t) => {
    const replica = await MongoMemoryReplSet.create({
      binary: {
        downloadDir:
          process.env.MONGOMS_DOWNLOAD_DIR ||
          resolve(".tool-cache/mongodb-binaries"),
      },
      instanceOpts: [{ launchTimeout: 60000 }],
      replSet: { count: 1, storageEngine: "wiredTiger" },
    });
    process.env.MONGODB_URI = replica.getUri();
    process.env.MONGODB_DB_NAME = "teamly_intelligence_test";
    try {
      const connection = await connectMongo(),
        db = createDatabase(connection, "test"),
        org = db.collection("organizations").doc("org");
      await ensureIndexes(connection);
      await org.create({
        product: "Teamly",
        name: "Synthetic",
        primaryAdminUid: "admin",
        timeZone: "UTC",
        workingDays: [0, 1, 2, 3, 4, 5, 6],
      });
      for (const [id, role, departmentId, name] of [
        ["admin", "admin", "d", "Admin Example"],
        ["manager", "manager", "d", "Manager Example"],
        ["peer", "manager", "d", "Peer Example"],
        ["e1", "employee", "d", "Alex Example"],
        ["e2", "employee", "d", "Riley Example"],
        ["e3", "employee", "x", "Morgan Example"],
      ]) {
        await org
          .collection("employees")
          .doc(id)
          .create({
            uid: id,
            role,
            departmentId,
            name,
            email: `${id}@example.invalid`,
            active: true,
          });
        await db.collection("users").doc(id).create({ organizationId: "org" });
      }
      for (const [id, name] of [
        ["d", "Engineering"],
        ["x", "Support"],
      ])
        await org
          .collection("departments")
          .doc(id)
          .create({ name, active: true, minimumStaffing: 5 });
      await org
        .collection("leaveTypes")
        .doc("PL")
        .create({
          code: "PL",
          name: "Paid leave",
          active: true,
          paid: true,
          yearlyQuota: 20,
        });
      for (const uid of ["admin", "manager", "peer", "e1", "e2"])
        await org
          .collection("leaveBalances")
          .doc(`${uid}_2099`)
          .create({
            employeeId: uid,
            year: 2099,
            leaves: [
              {
                leaveTypeCode: "PL",
                allocated: 20,
                balance: uid === "e1" ? 15 : 18,
              },
            ],
          });
      for (const [id, uid, chargedDates] of [
        ["a", "e1", ["2099-06-11"]],
        ["b", "e2", ["2099-06-10", "2099-06-12"]],
        ["c", "manager", ["2099-06-11"]],
        ["d", "peer", ["2099-06-11"]],
        ["e", "admin", ["2099-06-11"]],
      ])
        await org
          .collection("leaveRequests")
          .doc(id)
          .create({
            employeeId: uid,
            employeeName: uid,
            departmentId: "d",
            leaveTypeCode: "PL",
            leaveStartDate: id === "b" ? "2099-06-10" : "2099-06-11",
            leaveEndDate: id === "b" ? "2099-06-12" : "2099-06-11",
            chargedDates,
            days: chargedDates.length,
            year: 2099,
            type: "PAID",
            paid: true,
            reserved: true,
            status: "APPROVED",
            reason: "NEVER_SEND_PRIVATE_REASON",
            remarks: "NEVER_SEND_PRIVATE_REMARK",
            createdAt: "2099-06-01T00:00:00Z",
          });
      await org
        .collection("holidays")
        .doc("closed")
        .create({
          name: "Synthetic closed day",
          date: "2099-06-12",
          scope: "organization",
          scopeKey: "organization::",
          category: "company",
          active: true,
        });
      const manager = {
          db,
          org,
          organizationId: "org",
          uid: "manager",
          role: "manager",
          active: true,
        },
        admin = { ...manager, uid: "admin", role: "admin" };
      await t.test(
        "leave visibility, charged-day scope and private projection follow existing hierarchy",
        async () => {
          const query = plan("leaves", "on_leave", {
            status: "APPROVED",
            dateRange: "TODAY",
          });
          const data = await executeQuery(manager, query, [], context(query));
          assert.equal(data.totalCount, 1);
          assert.equal(data.rows[0].employee, "Alex Example");
          assert.equal(JSON.stringify(data).includes("NEVER_SEND"), false);
          assert.equal(
            JSON.stringify(data).includes("@example.invalid"),
            false,
          );
          const adminData = await executeQuery(
            admin,
            query,
            [],
            context(query),
          );
          assert.equal(adminData.totalCount, 3);
          const all = plan("leaves", "count");
          assert.equal(
            (await executeQuery(manager, all, [], context(all))).stats[0].value,
            2,
          );
          const mine = plan("leaves", "list", { scope: "mine" });
          assert.equal(
            (await executeQuery(manager, mine, [], context(mine))).totalCount,
            1,
          );
          const peer = plan("leaves", "list", {
            employeeRef: "EMP_111111111111",
          });
          await assert.rejects(
            executeQuery(
              manager,
              peer,
              [{ token: "EMP_111111111111", kind: "EMP", id: "peer" }],
              context(peer),
            ),
            { status: 403 },
          );
          await assert.rejects(
            executeQuery(
              manager,
              peer,
              [{ token: "EMP_111111111111", kind: "EMP", id: "foreign" }],
              context(peer),
            ),
            { status: 404 },
          );
        },
      );
      await t.test(
        "employee, department and balance totals are calculated before pagination",
        async () => {
          const employees = plan("employees", "list", {}, 1);
          const directory = await executeQuery(
            manager,
            employees,
            [],
            context(employees),
          );
          assert.equal(directory.totalCount, 6);
          assert.equal(directory.stats[0].value, 6);
          assert.equal(directory.rows.length, 1);
          const departments = plan("departments", "compare", {}, 1);
          const compared = await executeQuery(
            manager,
            departments,
            [],
            context(departments),
          );
          assert.equal(compared.totalCount, 2);
          assert.equal(compared.stats[1].value, 6);
          const balances = plan("balances", "summary", { year: 2099 });
          const data = await executeQuery(
            manager,
            balances,
            [],
            context(balances),
          );
          assert.equal(data.stats[0].value, 60);
          assert.equal(data.stats[1].value, 51);
          assert.equal(data.stats[2].value, 9);
          const restricted = plan("balances", "list", {
            employeeRef: "EMP_111111111111",
            year: 2099,
          });
          await assert.rejects(
            executeQuery(
              manager,
              restricted,
              [{ token: "EMP_111111111111", kind: "EMP", id: "peer" }],
              context(restricted),
            ),
            { status: 403 },
          );
          assert.equal(
            (await executeQuery(admin, balances, [], context(balances)))
              .stats[0].value,
            100,
          );
        },
      );
      await t.test(
        "holidays and availability reuse existing working-day and staffing algorithms",
        async () => {
          const holidays = plan("holidays", "list", {
            dateRange: "THIS_MONTH",
          });
          assert.equal(
            (await executeQuery(manager, holidays, [], context(holidays)))
              .totalCount,
            1,
          );
          const availability = plan("availability", "conflicts", {
            dateRange: "CUSTOM",
            from: "2099-06-12",
            to: "2099-06-12",
          });
          assert.equal(
            (
              await executeQuery(
                manager,
                availability,
                [],
                context(availability),
              )
            ).totalCount,
            0,
          );
          const today = plan("availability", "list", { dateRange: "TODAY" });
          const result = await executeQuery(manager, today, [], context(today));
          assert.ok(result.rows.some((r) => r.conflict));
          assert.equal(JSON.stringify(result).includes("NEVER_SEND"), false);
        },
      );
      await t.test(
        "service and REST handler resolve entities locally and refresh authorization after planning",
        async () => {
          let captured;
          const service = createIntelligenceService({
            planner: async (input) => {
              captured = input;
              const ref = input.references.find((r) => r.kind === "DEPT");
              return plan("employees", "count", {
                departmentRefs: ref ? [ref.token] : [],
              });
            },
            clock: () => now,
          });
          const response = await service(manager, {
            prompt: "How many employees in Engineering?",
          });
          assert.equal(response.stats[0].value, 5);
          assert.equal(JSON.stringify(captured).includes("Engineering"), false);
          assert.equal(JSON.stringify(captured).includes('"id"'), false);
          const handler = createQueryHandler({
            authenticateRequest: async () => manager,
            query: service,
          });
          const rest = await handler(
            new Request("http://localhost/api/ai/query", {
              method: "POST",
              body: JSON.stringify({ prompt: "Count employees" }),
            }),
          );
          assert.equal(rest.status, 200);
          assert.equal((await rest.json()).data.stats[0].value, 6);
          const revoked = createIntelligenceService({
            planner: async () => {
              await org
                .collection("employees")
                .doc("manager")
                .update({ role: "employee" });
              return plan("employees", "count");
            },
            rateLimit: async () => {},
            clock: () => now,
          });
          await assert.rejects(
            revoked(manager, { prompt: "Count employees" }),
            { status: 403 },
          );
          await org
            .collection("employees")
            .doc("manager")
            .update({ role: "manager" });
        },
      );
      await t.test(
        "organization isolation and unknown references fail closed",
        async () => {
          await db.models.employees.create({
            _id: "other:foreign",
            recordId: "foreign",
            organizationId: "other",
            uid: "foreign",
            name: "Foreign Person",
            email: "foreign@example.invalid",
            role: "employee",
            active: true,
          });
          const count = plan("employees", "count");
          assert.equal(
            (await executeQuery(manager, count, [], context(count))).stats[0]
              .value,
            6,
          );
          await assert.rejects(
            executeQuery(
              { ...manager, role: "employee" },
              count,
              [],
              context(count),
            ),
            { status: 403 },
          );
          await assert.rejects(
            executeQuery(
              manager,
              plan("employees", "list", { employeeRef: "EMP_111111111111" }),
              [],
              context(count),
            ),
            { status: 400 },
          );
        },
      );
      await t.test(
        "quota increments are atomic, persistent, expiring and organization scoped",
        async () => {
          const quotaActor = { ...manager, uid: "quota" };
          const results = await Promise.allSettled(
            Array.from({ length: 15 }, () =>
              enforceRateLimit(quotaActor, 100000),
            ),
          );
          assert.equal(
            results.filter((r) => r.status === "fulfilled").length,
            10,
          );
          assert.ok(
            results
              .filter((r) => r.status === "rejected")
              .every((r) => r.reason.status === 429),
          );
          assert.ok(
            (
              await connection.db.collection("intelligenceRateLimits").indexes()
            ).some((index) => index.expireAfterSeconds === 0),
          );
          await enforceRateLimit(quotaActor, 180000);
        },
      );
      await t.test(
        "counts and stable pages operate beyond the legacy 5000-record limit",
        async () => {
          await db.models.employees.insertMany(
            Array.from({ length: 5001 }, (_, index) => ({
              _id: `org:bulk${index}`,
              recordId: `bulk${index}`,
              organizationId: "org",
              uid: `bulk${index}`,
              role: "employee",
              name: `Synthetic Worker ${String(index).padStart(5, "0")}`,
              email: `bulk${index}@example.invalid`,
              active: true,
              departmentId: "x",
            })),
          );
          const query = plan("employees", "list", { active: true }, 50),
            first = await executeQuery(manager, query, [], context(query)),
            second = await executeQuery(manager, query, [], context(query), 2);
          assert.equal(first.totalCount, 5007);
          assert.equal(first.stats[0].value, 5007);
          assert.equal(first.rows.length, 50);
          assert.equal(
            new Set([...first.rows, ...second.rows].map((r) => r.employee))
              .size,
            100,
          );
        },
      );
    } finally {
      await closeMongo();
      await replica.stop();
    }
  },
);
