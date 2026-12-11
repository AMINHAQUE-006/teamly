import "server-only";
import { assert, datesBetween } from "../../../lib/domain.mjs";
import { canReviewLeave, canManageBalance, ROLES } from "../../../lib/rbac.mjs";
import { leavePipeline } from "../../../repositories/leave-queries.mjs";
import { getAvailability } from "../../../services/availability.service.js";
import { queryHolidays } from "../../../services/holiday.service.js";
import { querySchema } from "../schemas/query.schema.mjs";
import { INTELLIGENCE } from "../constants.mjs";
import { requireIntelligence } from "../lib/permissions.mjs";

const departmentJoin = (field = "$departmentId") => [
  {
    $lookup: {
      from: "departments",
      let: { department: field, org: "$organizationId" },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $eq: ["$recordId", "$$department"] },
                { $eq: ["$organizationId", "$$org"] },
              ],
            },
          },
        },
        { $project: { name: 1 } },
      ],
      as: "department",
    },
  },
  {
    $set: {
      departmentName: {
        $ifNull: [{ $arrayElemAt: ["$department.name", 0] }, "Unassigned"],
      },
    },
  },
];
const employeeJoin = [
  {
    $lookup: {
      from: "employees",
      let: { employee: "$employeeId", org: "$organizationId" },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $eq: ["$recordId", "$$employee"] },
                { $eq: ["$organizationId", "$$org"] },
              ],
            },
          },
        },
        {
          $project: {
            name: 1,
            uid: 1,
            role: 1,
            active: 1,
            departmentId: 1,
            organizationId: 1,
          },
        },
      ],
      as: "employee",
    },
  },
  { $unwind: "$employee" },
];
const column = (key, label) => ({ key, label });
async function aggregatePage(
  model,
  pipeline,
  project,
  page,
  limit,
  sort = { _id: 1 },
  totals = [],
) {
  const [result] = await model
    .aggregate([
      ...pipeline,
      {
        $facet: {
          items: [
            { $sort: sort },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            { $project: { _id: 0, ...project } },
          ],
          count: [{ $count: "total" }],
          totals,
        },
      },
    ])
    .option({ maxTimeMS: 10000 })
    .exec();
  return {
    rows: result.items,
    totalCount: result.count[0]?.total || 0,
    totals: result.totals[0] || {},
  };
}
export async function resolveReferences(actor, plan, references) {
  const selected = (token, kind) => {
    if (!token) return null;
    const reference = references.find(
      (r) => r.token === token && r.kind === kind,
    );
    assert(
      reference,
      400,
      "AI_QUERY_INVALID",
      "The planner selected an unknown entity. Please rephrase the question.",
    );
    return reference.id;
  };
  const employeeId = selected(plan.filters.employeeRef, "EMP"),
    departmentIds = plan.filters.departmentRefs.map((ref) =>
      selected(ref, "DEPT"),
    ),
    typeId = selected(plan.filters.leaveTypeRef, "TYPE");
  const [employee, departments, leaveType] = await Promise.all([
    employeeId
      ? actor.db.models.employees
          .findOne({
            organizationId: actor.organizationId,
            recordId: employeeId,
          })
          .select("uid role active organizationId departmentId")
          .lean()
      : null,
    departmentIds.length
      ? actor.db.models.departments
          .find({
            organizationId: actor.organizationId,
            recordId: { $in: departmentIds },
          })
          .select("recordId")
          .lean()
      : [],
    typeId
      ? actor.db.models.leaveTypes
          .findOne({ organizationId: actor.organizationId, recordId: typeId })
          .select("code")
          .lean()
      : null,
  ]);
  assert(
    !employeeId || employee,
    404,
    "AI_ENTITY_CHANGED",
    "The selected employee is no longer available.",
  );
  assert(
    departments.length === new Set(departmentIds).size &&
      (!typeId || leaveType),
    404,
    "AI_ENTITY_CHANGED",
    "A selected department or leave type is no longer available.",
  );
  if (plan.domain === "leaves" && employee)
    assert(
      plan.filters.scope === "mine"
        ? employee.uid === actor.uid
        : canReviewLeave(actor, employee),
      403,
      "AI_SCOPE_FORBIDDEN",
      "This employee's leave is outside your authorized scope. Use 'my leave' for your own requests.",
    );
  if (plan.domain === "balances" && employee)
    assert(
      employee.uid === actor.uid || canManageBalance(actor, employee),
      403,
      "AI_SCOPE_FORBIDDEN",
      "This employee's balances are outside your authorized scope.",
    );
  if (plan.filters.scope === "mine" && employeeId)
    assert(
      employeeId === actor.uid,
      403,
      "AI_SCOPE_FORBIDDEN",
      "Personal scope cannot select another employee.",
    );
  return { employeeId, departmentIds, leaveTypeCode: leaveType?.code };
}
function validateDomainFilters(plan) {
  const { domain, filters: f } = plan;
  assert(
    !f.status || domain === "leaves",
    400,
    "AI_CLARIFICATION_REQUIRED",
    "Request status is supported only for leave queries.",
  );
  assert(
    !f.category || domain === "holidays",
    400,
    "AI_CLARIFICATION_REQUIRED",
    "Holiday categories apply only to holiday queries.",
  );
  assert(
    !f.leaveTypeRef || ["leaves", "balances"].includes(domain),
    400,
    "AI_CLARIFICATION_REQUIRED",
    "Leave types apply only to leave or balance queries.",
  );
  assert(
    !f.employeeRef || ["employees", "leaves", "balances"].includes(domain),
    400,
    "AI_CLARIFICATION_REQUIRED",
    "Ask about an employee using the employee, leave or balance domain.",
  );
  assert(
    f.active === null ||
      ["employees", "departments", "holidays"].includes(domain),
    400,
    "AI_CLARIFICATION_REQUIRED",
    "Active status is unsupported for this query.",
  );
  if (["employees", "departments", "balances"].includes(domain))
    assert(
      ["ALL", "TODAY", "THIS_YEAR"].includes(f.dateRange),
      400,
      "AI_CLARIFICATION_REQUIRED",
      "Employee and balance data are current records, not historical snapshots.",
    );
  if (domain !== "balances")
    assert(
      !f.year || f.dateRange === "THIS_YEAR",
      400,
      "AI_CLARIFICATION_REQUIRED",
      "Use a date period for year-specific queries.",
    );
  if (["leaves", "holidays"].includes(domain))
    assert(
      f.departmentRefs.length <= 1,
      400,
      "AI_CLARIFICATION_REQUIRED",
      "Ask about one department per leave or holiday question.",
    );
}
export async function executeQuery(
  actor,
  rawPlan,
  references,
  context,
  page = 1,
) {
  requireIntelligence(actor);
  const parsed = querySchema.safeParse(rawPlan);
  assert(
    parsed.success,
    400,
    "AI_QUERY_INVALID",
    "The planner returned an unsupported query. Please rephrase your question.",
  );
  const plan = parsed.data;
  validateDomainFilters(plan);
  const selection = await resolveReferences(actor, plan, references),
    f = plan.filters,
    limit = plan.limit;
  const base = { organizationId: actor.organizationId };
  const result = {
    domain: plan.domain,
    operation: plan.operation,
    page,
    limit,
    dateContext: context,
    columns: [],
    rows: [],
    stats: [],
    totalCount: 0,
  };
  const stat = (label, value) => ({ label, value });
  if (plan.domain === "employees") {
    if (f.active !== null) base.active = f.active;
    if (selection.departmentIds.length)
      base.departmentId = { $in: selection.departmentIds };
    if (selection.employeeId || f.scope === "mine")
      base.recordId = selection.employeeId || actor.uid;
    let pipeline = [{ $match: base }, ...departmentJoin()];
    if (plan.operation === "summary")
      pipeline.push({
        $group: {
          _id: "$departmentId",
          department: { $first: "$departmentName" },
          employees: { $sum: 1 },
          active: { $sum: { $cond: ["$active", 1, 0] } },
        },
      });
    const project =
      plan.operation === "summary"
        ? { department: 1, employees: 1, active: 1 }
        : {
            employee: "$name",
            department: "$departmentName",
            designation: { $ifNull: ["$designation", ""] },
            role: "$role",
            active: "$active",
          };
    const data = await aggregatePage(
      actor.db.models.employees,
      pipeline,
      project,
      page,
      limit,
      plan.operation === "summary"
        ? { department: 1, _id: 1 }
        : { name: 1, _id: 1 },
      [
        {
          $group: {
            _id: null,
            employees: {
              $sum: plan.operation === "summary" ? "$employees" : 1,
            },
          },
        },
      ],
    );
    Object.assign(result, data);
    result.columns =
      plan.operation === "summary"
        ? [
            column("department", "Department"),
            column("employees", "Employees"),
            column("active", "Active employees"),
          ]
        : [
            column("employee", "Employee"),
            column("department", "Department"),
            column("designation", "Designation"),
            column("role", "Role"),
            column("active", "Active"),
          ];
    result.stats = [stat("Matching employees", data.totals.employees || 0)];
  } else if (plan.domain === "departments") {
    if (f.active !== null) base.active = f.active;
    if (selection.departmentIds.length)
      base.recordId = { $in: selection.departmentIds };
    const pipeline = [
      { $match: base },
      {
        $lookup: {
          from: "employees",
          let: { department: "$recordId", org: "$organizationId" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$departmentId", "$$department"] },
                    { $eq: ["$organizationId", "$$org"] },
                  ],
                },
              },
            },
            {
              $group: {
                _id: null,
                employees: { $sum: 1 },
                activeEmployees: { $sum: { $cond: ["$active", 1, 0] } },
              },
            },
          ],
          as: "staff",
        },
      },
      {
        $set: {
          employees: {
            $ifNull: [{ $arrayElemAt: ["$staff.employees", 0] }, 0],
          },
          activeEmployees: {
            $ifNull: [{ $arrayElemAt: ["$staff.activeEmployees", 0] }, 0],
          },
        },
      },
    ];
    Object.assign(
      result,
      await aggregatePage(
        actor.db.models.departments,
        pipeline,
        {
          department: "$name",
          employees: 1,
          activeEmployees: 1,
          minimumStaffing: { $ifNull: ["$minimumStaffing", 0] },
          active: 1,
        },
        page,
        limit,
        { name: 1, _id: 1 },
        [
          {
            $group: {
              _id: null,
              employees: { $sum: "$employees" },
              activeEmployees: { $sum: "$activeEmployees" },
            },
          },
        ],
      ),
    );
    result.columns = [
      column("department", "Department"),
      column("employees", "Employees"),
      column("activeEmployees", "Active employees"),
      column("minimumStaffing", "Minimum staffing"),
      column("active", "Active"),
    ];
    result.stats = [
      stat("Matching departments", result.totalCount),
      stat("Assigned employees", result.totals.employees || 0),
    ];
  } else if (plan.domain === "leaves") {
    const params = new URLSearchParams({
      ...(f.scope === "mine" && { mine: "true" }),
      ...(context.from && { from: context.from, to: context.to }),
      ...(selection.employeeId && { employeeId: selection.employeeId }),
      ...(selection.departmentIds[0] && {
        departmentId: selection.departmentIds[0],
      }),
      ...(selection.leaveTypeCode && {
        leaveTypeCode: selection.leaveTypeCode,
      }),
    });
    const pipeline = leavePipeline(actor, params);
    if (f.status || plan.operation === "on_leave")
      pipeline.push({
        $match: {
          status: plan.operation === "on_leave" ? "APPROVED" : f.status,
        },
      });
    if (plan.operation === "on_leave")
      assert(
        context.from && context.to,
        400,
        "AI_CLARIFICATION_REQUIRED",
        "Choose a date range for employees on leave.",
      );
    if (plan.operation === "on_leave")
      pipeline.push({
        $match: {
          chargedDates: { $in: datesBetween(context.from, context.to, 93) },
        },
      });
    pipeline.push(...departmentJoin("$requester.departmentId"));
    pipeline.push({
      $set: {
        chargedInRange: context.from
          ? {
              $size: {
                $filter: {
                  input: "$chargedDates",
                  as: "day",
                  cond: {
                    $and: [
                      { $gte: ["$$day", context.from] },
                      { $lte: ["$$day", context.to] },
                    ],
                  },
                },
              },
            }
          : "$days",
      },
    });
    if (plan.operation === "summary")
      pipeline.push({
        $group: {
          _id: "$status",
          status: { $first: "$status" },
          requests: { $sum: 1 },
          chargedDays: { $sum: "$chargedInRange" },
        },
      });
    if (plan.operation === "on_leave")
      pipeline.push({
        $group: {
          _id: "$employeeId",
          employee: { $first: "$requester.name" },
          department: { $first: "$departmentName" },
          chargedDays: { $sum: "$chargedInRange" },
        },
      });
    const project =
      plan.operation === "summary"
        ? { status: 1, requests: 1, chargedDays: 1 }
        : plan.operation === "on_leave"
          ? { employee: 1, department: 1, chargedDays: 1 }
          : {
              employee: "$requester.name",
              department: "$departmentName",
              leaveType: "$leaveTypeCode",
              status: 1,
              from: "$leaveStartDate",
              to: "$leaveEndDate",
              chargedDays: "$chargedInRange",
            };
    Object.assign(
      result,
      await aggregatePage(
        actor.db.models.leaveRequests,
        pipeline,
        project,
        page,
        limit,
        plan.operation === "list" || plan.operation === "count"
          ? { createdAt: -1, _id: 1 }
          : { _id: 1 },
        [
          {
            $group: {
              _id: null,
              requests: {
                $sum: plan.operation === "summary" ? "$requests" : 1,
              },
              chargedDays: {
                $sum:
                  plan.operation === "summary" || plan.operation === "on_leave"
                    ? "$chargedDays"
                    : "$chargedInRange",
              },
            },
          },
        ],
      ),
    );
    result.columns =
      plan.operation === "summary"
        ? [
            column("status", "Status"),
            column("requests", "Requests"),
            column("chargedDays", "Charged days in range"),
          ]
        : plan.operation === "on_leave"
          ? [
              column("employee", "Employee"),
              column("department", "Department"),
              column("chargedDays", "Leave days in range"),
            ]
          : [
              column("employee", "Employee"),
              column("department", "Department"),
              column("leaveType", "Leave type"),
              column("status", "Status"),
              column("from", "From"),
              column("to", "To"),
              column("chargedDays", "Charged days in range"),
            ];
    result.stats = [
      stat(
        plan.operation === "on_leave"
          ? "Employees on leave"
          : "Matching requests",
        result.totals.requests || 0,
      ),
      stat("Charged days in range", result.totals.chargedDays || 0),
    ];
  } else if (plan.domain === "holidays") {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      active: String(f.active ?? true),
      ...(context.from && { from: context.from, to: context.to }),
      ...(f.category && { category: f.category }),
      ...(selection.departmentIds[0] && {
        departmentId: selection.departmentIds[0],
      }),
      ...(f.scope === "mine" && { mine: "true" }),
    });
    const data = await queryHolidays(actor, params);
    result.rows = data.items.map((h) => ({
      holiday: h.name,
      date: h.date,
      category: h.category || "company",
      scope: h.scope || (h.calendarId ? "calendar" : "organization"),
      active: h.active !== false,
    }));
    result.totalCount = data.totalCount;
    result.columns = [
      column("holiday", "Holiday"),
      column("date", "Date"),
      column("category", "Category"),
      column("scope", "Scope"),
      column("active", "Active"),
    ];
    result.stats = [stat("Matching holidays", data.totalCount)];
  } else if (plan.domain === "balances") {
    base.year = context.year;
    if (selection.employeeId || f.scope === "mine")
      base.employeeId = selection.employeeId || actor.uid;
    const roles = Object.keys(ROLES).filter((role) =>
      canManageBalance(actor, {
        uid: "__other__",
        organizationId: actor.organizationId,
        role,
      }),
    );
    const pipeline = [
      { $match: base },
      ...employeeJoin,
      {
        $match: {
          $or: [
            { "employee.uid": actor.uid },
            { "employee.role": { $in: roles } },
          ],
        },
      },
    ];
    if (selection.departmentIds.length)
      pipeline.push({
        $match: { "employee.departmentId": { $in: selection.departmentIds } },
      });
    pipeline.push(...departmentJoin("$employee.departmentId"), {
      $unwind: "$leaves",
    });
    if (selection.leaveTypeCode)
      pipeline.push({
        $match: { "leaves.leaveTypeCode": selection.leaveTypeCode },
      });
    pipeline.push({
      $set: {
        allocated: "$leaves.allocated",
        remaining: "$leaves.balance",
        consumed: { $subtract: ["$leaves.allocated", "$leaves.balance"] },
      },
    });
    if (plan.operation === "summary")
      pipeline.push({
        $group: {
          _id: "$leaves.leaveTypeCode",
          leaveType: { $first: "$leaves.leaveTypeCode" },
          allocated: { $sum: "$allocated" },
          remaining: { $sum: "$remaining" },
          consumed: { $sum: "$consumed" },
        },
      });
    Object.assign(
      result,
      await aggregatePage(
        actor.db.models.leaveBalances,
        pipeline,
        plan.operation === "summary"
          ? { leaveType: 1, allocated: 1, remaining: 1, consumed: 1 }
          : {
              employee: "$employee.name",
              department: "$departmentName",
              leaveType: "$leaves.leaveTypeCode",
              year: 1,
              allocated: 1,
              remaining: 1,
              consumed: 1,
            },
        page,
        limit,
        plan.operation === "summary"
          ? { _id: 1 }
          : { "employee.name": 1, _id: 1, "leaves.leaveTypeCode": 1 },
        [
          {
            $group: {
              _id: null,
              allocated: { $sum: "$allocated" },
              remaining: { $sum: "$remaining" },
              consumed: { $sum: "$consumed" },
            },
          },
        ],
      ),
    );
    result.columns = [
      ...(plan.operation === "summary"
        ? []
        : [
            column("employee", "Employee"),
            column("department", "Department"),
            column("year", "Year"),
          ]),
      column("leaveType", "Leave type"),
      column("allocated", "Allocated days"),
      column("remaining", "Remaining days"),
      column("consumed", "Used or reserved days"),
    ];
    result.stats = [
      stat("Allocated days", result.totals.allocated || 0),
      stat("Remaining days", result.totals.remaining || 0),
      stat("Used or reserved days", result.totals.consumed || 0),
    ];
  } else if (plan.domain === "availability") {
    assert(
      context.from && context.to,
      400,
      "AI_CLARIFICATION_REQUIRED",
      "Choose a date period for availability.",
    );
    const days = datesBetween(context.from, context.to, INTELLIGENCE.dateLimit);
    const departmentCount = await actor.db.models.departments.countDocuments({
      organizationId: actor.organizationId,
      active: true,
    });
    assert(
      departmentCount * days.length <= 10000,
      400,
      "AI_RANGE_LIMIT",
      "Narrow the availability date range for this organization.",
    );
    const params = new URLSearchParams({
      from: context.from,
      to: context.to,
      ...(selection.departmentIds.length === 1 && {
        departmentId: selection.departmentIds[0],
      }),
    });
    let rows = (await getAvailability(actor, params)).filter(
      (r) =>
        !selection.departmentIds.length ||
        selection.departmentIds.includes(r.departmentId),
    );
    if (plan.operation === "conflicts") rows = rows.filter((r) => r.conflict);
    const totals = rows.reduce(
      (sum, r) => ({
        available: sum.available + r.available,
        working: sum.working + r.working,
        onLeave: sum.onLeave + r.unavailable,
        conflicts: sum.conflicts + (r.conflict ? 1 : 0),
      }),
      { available: 0, working: 0, onLeave: 0, conflicts: 0 },
    );
    if (["summary", "compare"].includes(plan.operation)) {
      const groups = new Map();
      for (const row of rows) {
        const group = groups.get(row.departmentId) || {
          department: row.departmentName,
          available: 0,
          working: 0,
          onLeave: 0,
          conflicts: 0,
        };
        group.available += row.available;
        group.working += row.working;
        group.onLeave += row.unavailable;
        group.conflicts += row.conflict ? 1 : 0;
        groups.set(row.departmentId, group);
      }
      rows = [...groups.values()].map((r) => ({
        ...r,
        coverage: r.working
          ? Math.round((r.available / r.working) * 1000) / 10
          : null,
      }));
      result.columns = [
        column("department", "Department"),
        column("available", "Available worker-days"),
        column("working", "Working worker-days"),
        column("onLeave", "Leave worker-days"),
        column("coverage", "Coverage %"),
        column("conflicts", "Conflict days"),
      ];
    } else {
      rows = rows.map((r) => ({
        date: r.date,
        department: r.departmentName,
        working: r.working,
        available: r.available,
        onLeave: r.unavailable,
        pending: r.pending,
        minimum: r.minimumStaffing,
        nonWorking: r.nonWorkingDay,
        conflict: r.conflict,
        holidays: r.holidays.map((h) => h.name).join(", "),
      }));
      result.columns = [
        column("date", "Date"),
        column("department", "Department"),
        column("working", "Working staff"),
        column("available", "Available"),
        column("onLeave", "On leave"),
        column("pending", "Pending"),
        column("minimum", "Minimum staffing"),
        column("nonWorking", "Non-working day"),
        column("conflict", "Staffing conflict"),
        column("holidays", "Holidays"),
      ];
    }
    rows.sort(
      (a, b) =>
        (a.date || "").localeCompare(b.date || "") ||
        a.department.localeCompare(b.department),
    );
    result.totalCount = rows.length;
    result.rows = rows.slice((page - 1) * limit, page * limit);
    result.stats = [
      stat(
        days.length === 1 ? "Available employees" : "Available worker-days",
        totals.available,
      ),
      stat(
        days.length === 1 ? "Working employees" : "Working worker-days",
        totals.working,
      ),
      stat("Department-days with conflicts", totals.conflicts),
    ];
  }
  if (plan.operation === "count") result.rows = [];
  return result;
}
