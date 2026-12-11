import "server-only";
import {
  assert,
  availabilityForDate,
  datesBetween,
  dateOnly,
  todayIn,
} from "../lib/domain.mjs";
import {
  canReviewLeave,
  hasPermission,
  requirePermission,
} from "../lib/rbac.mjs";
import { holidayApplies } from "../lib/holiday-rules.mjs";
import { get, list } from "../lib/api/server.js";
import { holidaysInRange } from "./holiday.service.js";
import {
  queryLeaveRequests,
  rangeRequests,
} from "../repositories/leave-queries.mjs";

export async function getAvailability(actor, params) {
  requirePermission(actor, "availability.view");
  const settings = (await actor.org.get()).data();
  const start = params.get("from") || todayIn(settings.timeZone),
    end = params.get("to") || start;
  const dates = datesBetween(start, end, params.has("requestId") ? 366 : 93);
  const [employees, departments, requests, holidays, calendars] =
    await Promise.all([
      list(actor.org.collection("employees")),
      list(actor.org.collection("departments")),
      rangeRequests(actor, start, end),
      holidaysInRange(actor, start, end),
      list(actor.org.collection("workCalendars")),
    ]);
  let proposed;
  if (params.get("requestId")) {
    requirePermission(actor, "leave.review");
    proposed = await get(
      actor.org.collection("leaveRequests"),
      params.get("requestId"),
    );
    const requester = employees.find((e) => e.id === proposed.employeeId);
    assert(
      canReviewLeave(actor, requester),
      403,
      "FORBIDDEN",
      "Request is outside your review scope.",
    );
    assert(
      proposed.status === "PENDING",
      409,
      "INVALID_TRANSITION",
      "Preview a pending request.",
    );
  }
  const effectiveDepartment = proposed
    ? employees.find((e) => e.id === proposed.employeeId)?.departmentId
    : actor.role === "employee"
      ? actor.departmentId || "__none__"
      : params.get("departmentId");
  return dates
    .flatMap((date) => {
      const working = employees.filter((e) => {
        const calendar =
          calendars.find((c) => c.id === e.workCalendarId && c.active) ||
          settings;
        return (
          calendar.workingDays.includes(dateOnly(date).getUTCDay()) &&
          !holidays.some(
            (h) =>
              h.date === date &&
              h.category !== "optional" &&
              holidayApplies(h, e),
          )
        );
      });
      return availabilityForDate(
        working,
        departments,
        requests,
        date,
        proposed,
      ).map((row) => ({
        ...row,
        total: employees.filter(
          (e) => e.active && e.departmentId === row.departmentId,
        ).length,
        working: row.total,
        nonWorkingDay: row.total === 0,
        conflict: row.total > 0 && row.conflict,
        pending: requests.filter(
          (r) =>
            r.status === "PENDING" &&
            r.departmentId === row.departmentId &&
            r.chargedDates.includes(date),
        ).length,
        holidays: holidays
          .filter(
            (h) =>
              h.date === date &&
              (holidayApplies(h, { departmentId: row.departmentId }) ||
                employees.some(
                  (e) =>
                    e.departmentId === row.departmentId && holidayApplies(h, e),
                )),
          )
          .map((h) => ({ name: h.name, category: h.category || "company" })),
      }));
    })
    .filter(
      (row) => !effectiveDepartment || row.departmentId === effectiveDepartment,
    );
}
export async function dashboard(actor) {
  const settings = (await actor.org.get()).data(),
    today = todayIn(settings.timeZone);
  const operational = hasPermission(actor, "dashboard.operational");
  const params = new URLSearchParams({
    today,
    limit: "10",
    ...(operational ? {} : { mine: "true" }),
  });
  const [
    queue,
    upcoming,
    availability,
    holidays,
    balances,
    employeeCount,
    departmentCount,
  ] = await Promise.all([
    queryLeaveRequests(actor, params),
    queryLeaveRequests(
      actor,
      new URLSearchParams({
        mine: "true",
        status: "APPROVED",
        from: today,
        limit: "10",
        sort: "leaveStartDate",
        direction: "asc",
      }),
    ),
    getAvailability(actor, new URLSearchParams({ from: today })),
    holidaysInRange(
      actor,
      today,
      new Date(Date.parse(today + "T00:00:00Z") + 366 * 86400000)
        .toISOString()
        .slice(0, 10),
    ),
    list(
      actor.org
        .collection("leaveBalances")
        .where("employeeId", "==", actor.uid)
        .where("year", "==", Number(today.slice(0, 4))),
    ),
    actor.db.models.employees.countDocuments({
      organizationId: actor.organizationId,
      active: true,
    }),
    actor.db.models.departments.countDocuments({
      organizationId: actor.organizationId,
      active: true,
    }),
  ]);
  return {
    today,
    operational,
    totalEmployees: employeeCount,
    totalDepartments: departmentCount,
    onLeave: availability.reduce((n, r) => n + r.unavailable, 0),
    available: availability.reduce((n, r) => n + r.available, 0),
    pending: queue.summary.PENDING || 0,
    upcoming: upcoming.items,
    availability,
    conflicts: availability.filter((r) => r.conflict),
    balances: balances[0]?.leaves || [],
    holidays: holidays
      .filter((h) => operational || holidayApplies(h, actor))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5),
  };
}
