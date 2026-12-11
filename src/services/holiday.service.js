import "server-only";
import { currentActor as trustedActor } from "./authorization.mjs";
import { assert, dateOnly } from "../lib/domain.mjs";
import { holidaySchema } from "../lib/validation/schemas.js";
import { holidayApplies } from "../lib/holiday-rules.mjs";
import { hasPermission, requirePermission } from "../lib/rbac.mjs";
import { get, id, now } from "../lib/api/server.js";
import { pageOptions } from "../repositories/leave-queries.mjs";

export async function holidaysInRange(actor, start, end, tx) {
  const ref = actor.org
    .collection("holidays")
    .matching({ active: { $ne: false }, date: { $gte: start, $lte: end } });
  return (await (tx ? tx.get(ref) : ref.get())).docs.map((doc) => ({
    ...doc.data(),
    id: doc.id,
  }));
}
export async function employeeCalendar(actor, employee, settings, tx) {
  if (!employee.workCalendarId) return settings;
  const ref = actor.org
    .collection("workCalendars")
    .doc(employee.workCalendarId);
  const calendar = (await (tx ? tx.get(ref) : ref.get())).data();
  return calendar?.active ? calendar : settings;
}
export async function queryHolidays(actor, params) {
  requirePermission(actor, "holidays.view");
  const { page, limit } = pageOptions(params);
  const filter = { organizationId: actor.organizationId };
  const year = params.get("year"),
    month = params.get("month");
  if (year) {
    assert(
      /^\d{4}$/.test(year) && Number(year) >= 2000 && Number(year) <= 2200,
      400,
      "VALIDATION_ERROR",
      "Invalid year.",
    );
    assert(
      !month ||
        (/^\d{1,2}$/.test(month) && Number(month) >= 1 && Number(month) <= 12),
      400,
      "VALIDATION_ERROR",
      "Invalid month.",
    );
    filter.date = {
      $gte: `${year}-${month ? month.padStart(2, "0") : "01"}-01`,
      $lte: month
        ? new Date(Date.UTC(Number(year), Number(month), 0))
            .toISOString()
            .slice(0, 10)
        : `${year}-12-31`,
    };
  } else assert(!month, 400, "VALIDATION_ERROR", "Month requires a year.");
  if (params.get("from")) {
    dateOnly(params.get("from"));
    filter.date = { ...filter.date, $gte: params.get("from") };
  }
  if (params.get("to")) {
    dateOnly(params.get("to"));
    filter.date = { ...filter.date, $lte: params.get("to") };
  }
  if (params.has("active")) {
    assert(
      ["true", "false"].includes(params.get("active")),
      400,
      "VALIDATION_ERROR",
      "Invalid active filter.",
    );
    filter.active = params.get("active") === "true" ? { $ne: false } : false;
  }
  if (params.get("category")) {
    assert(
      ["company", "public", "optional"].includes(params.get("category")),
      400,
      "VALIDATION_ERROR",
      "Invalid category.",
    );
    if (params.get("category") === "company")
      filter.$and = [
        { $or: [{ category: "company" }, { category: { $exists: false } }] },
      ];
    else filter.category = params.get("category");
  }
  if (params.get("search")) {
    assert(
      params.get("search").length <= 100,
      400,
      "VALIDATION_ERROR",
      "Search is too long.",
    );
    filter.name = {
      $regex: params.get("search").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  }
  const manager =
    hasPermission(actor, "holidays.manage") && params.get("mine") !== "true";
  if (!manager)
    filter.$or = [
      { scope: "organization" },
      { scope: { $exists: false }, calendarId: null },
      { scope: "departments", departmentIds: actor.departmentId || "__none__" },
      { calendarId: actor.workCalendarId || "__none__" },
    ];
  if (params.get("departmentId")) {
    assert(
      manager || params.get("departmentId") === actor.departmentId,
      403,
      "FORBIDDEN",
      "Only your department holidays are accessible.",
    );
    filter.$and = [
      ...(filter.$and || []),
      {
        $or: [
          { scope: "organization" },
          { scope: { $exists: false }, calendarId: null },
          { departmentIds: params.get("departmentId") },
        ],
      },
    ];
  }
  const model = actor.db.models.holidays;
  const [rows, totalCount] = await Promise.all([
    model
      .find(filter)
      .sort({ date: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
      .exec(),
    model.countDocuments(filter),
  ]);
  return {
    items: rows.map(({ _id, recordId, ...h }) => ({ ...h, id: recordId })),
    totalCount,
    totalPages: Math.ceil(totalCount / limit),
    currentPage: page,
  };
}
export async function getHoliday(actor, holidayId) {
  const row = await get(actor.org.collection("holidays"), holidayId);
  assert(
    hasPermission(actor, "holidays.manage") ||
      holidayApplies({ ...row, active: true }, actor),
    403,
    "FORBIDDEN",
    "Holiday is outside your scope.",
  );
  return row;
}
export async function saveHoliday(actor, holidayId, values, remove = false) {
  requirePermission(actor, "holidays.manage");
  const ref = actor.org
    .collection("holidays")
    .doc(holidayId ? id(holidayId) : undefined);
  let impactCount = 0;
  await actor.db.runTransaction(async (tx) => {
    const [old, org, currentActor] = await Promise.all([
      tx.get(ref),
      tx.get(actor.org),
      tx.get(actor.org.collection("employees").doc(actor.uid)),
    ]);
    requirePermission(await trustedActor(actor, tx), "holidays.manage");
    if (holidayId) assert(old.exists, 404, "NOT_FOUND", "Holiday not found.");
    const previous = old.data() || {};
    const priorValues = Object.fromEntries(
      Object.keys(holidaySchema.shape)
        .filter((key) => previous[key] !== undefined)
        .map((key) => [key, previous[key]]),
    );
    if (!priorValues.scope)
      priorValues.scope = priorValues.calendarId ? "calendar" : "organization";
    const next = remove
      ? {
          ...previous,
          scope: priorValues.scope,
          departmentIds: previous.departmentIds || [],
          active: false,
        }
      : holidaySchema.parse({ ...(holidayId ? priorValues : {}), ...values });
    dateOnly(next.date);
    next.departmentIds =
      next.scope === "departments" ? [...next.departmentIds].sort() : [];
    next.calendarId = next.scope === "calendar" ? next.calendarId : null;
    for (const departmentId of next.departmentIds)
      assert(
        (
          await tx.get(actor.org.collection("departments").doc(departmentId))
        ).data()?.active,
        400,
        "VALIDATION_ERROR",
        "Select active departments.",
      );
    if (next.calendarId)
      assert(
        (
          await tx.get(
            actor.org.collection("workCalendars").doc(next.calendarId),
          )
        ).data()?.active,
        400,
        "VALIDATION_ERROR",
        "Select an active calendar.",
      );
    next.scopeKey = `${next.scope || "organization"}:${next.departmentIds.join(",")}:${next.calendarId || ""}`;
    const duplicateScope =
      next.scope === "departments"
        ? { scope: "departments", departmentIds: { $in: next.departmentIds } }
        : next.scope === "calendar"
          ? { calendarId: next.calendarId }
          : {
              $or: [
                { scope: "organization" },
                { scope: { $exists: false }, calendarId: null },
              ],
            };
    const duplicates = await tx.get(
      actor.org
        .collection("holidays")
        .matching({
          date: next.date,
          recordId: { $ne: ref.id },
          ...duplicateScope,
        })
        .limit(1),
    );
    assert(
      duplicates.empty,
      409,
      "CONFLICT",
      "A holiday already exists for this date and applicable scope. Edit or restore the existing holiday.",
    );
    // Count potential historical impact without modifying charge snapshots or balances.
    const dates = [...new Set([next.date, old.data()?.date].filter(Boolean))];
    impactCount = await actor.db.models.leaveRequests
      .countDocuments({
        organizationId: actor.organizationId,
        status: { $in: ["PENDING", "APPROVED"] },
        $or: dates.map((d) => ({
          leaveStartDate: { $lte: d },
          leaveEndDate: { $gte: d },
        })),
      })
      .session(tx.session);
    tx.set(ref, {
      ...next,
      createdBy: old.data()?.createdBy || actor.uid,
      updatedBy: actor.uid,
      createdAt: old.data()?.createdAt || now(),
      updatedAt: now(),
    });
    tx.update(actor.org, { revision: (org.data().revision || 0) + 1 });
    tx.update(currentActor.ref, {
      revision: (currentActor.data().revision || 0) + 1,
    });
  });
  return {
    ...(await get(actor.org.collection("holidays"), ref.id)),
    impactCount,
    warning: impactCount
      ? `${impactCount} pending or approved requests overlap the changed dates. Existing charges are preserved; any reconciliation requires a separate audited balance adjustment.`
      : null,
  };
}
