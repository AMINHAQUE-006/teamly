import "server-only";
import { holidayScope } from "../lib/holiday-rules.mjs";
import { assert } from "../lib/domain.mjs";
export async function migrateHolidays(
  connection,
  organizationId,
  apply = false,
) {
  const collection = connection.db.collection("holidays");
  const plans = [],
    keys = new Set(),
    conflicts = [];
  for await (const holiday of collection.find({ organizationId })) {
    const scope = holidayScope(holiday),
      departmentIds =
        scope === "departments"
          ? [...(holiday.departmentIds || [])].sort()
          : [];
    const scopeKey = `${scope}:${departmentIds.join(",")}:${scope === "calendar" ? holiday.calendarId || "" : ""}`;
    const key = `${holiday.date}:${scopeKey}`;
    if (keys.has(key)) conflicts.push({ date: holiday.date, scopeKey });
    keys.add(key);
    const values = {
      scope,
      scopeKey,
      category: holiday.category || "company",
      departmentIds,
      active: holiday.active !== false,
    };
    if (
      Object.entries(values).some(
        ([key, value]) =>
          JSON.stringify(holiday[key]) !== JSON.stringify(value),
      )
    )
      plans.push({ _id: holiday._id, values });
  }
  const indexes = await collection
    .listIndexes()
    .toArray()
    .catch((e) => {
      if (e.code === 26) return [];
      throw e;
    });
  const legacyIndex = indexes.find(
    (index) =>
      index.unique &&
      JSON.stringify(index.key) ===
        JSON.stringify({ organizationId: 1, date: 1, calendarId: 1 }),
  );
  if (apply) {
    assert(
      !conflicts.length,
      409,
      "MIGRATION_CONFLICT",
      "Duplicate holiday scopes require manual review. No changes applied.",
    );
    const session = await connection.startSession();
    try {
      await session.withTransaction(async () => {
        for (const plan of plans) {
          await collection.updateOne(
            { _id: plan._id, organizationId },
            { $set: plan.values },
            { session },
          );
          const { randomUUID } = await import("node:crypto");
          const eventId = randomUUID().replaceAll("-", "");
          await connection.db
            .collection("auditLogs")
            .insertOne(
              {
                _id: `${organizationId}:${eventId}`,
                recordId: eventId,
                organizationId,
                actorId: "migration",
                action: "holiday-scope-migration",
                resource: "holidays",
                resourceId: String(plan._id).split(":").pop(),
                changes: Object.keys(plan.values),
                createdAt: new Date().toISOString(),
              },
              { session },
            );
        }
      });
    } finally {
      await session.endSession();
    }
    const { ensureIndexes } = await import("../models/index.mjs");
    await ensureIndexes(connection);
    if (legacyIndex) await collection.dropIndex(legacyIndex.name);
  }
  return {
    dryRun: !apply,
    updates: plans.length,
    conflicts,
    legacyIndex: legacyIndex?.name || null,
  };
}
