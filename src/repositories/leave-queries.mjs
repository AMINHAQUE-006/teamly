import "server-only";
import { currentActor } from "../services/authorization.mjs";
import { assert, dateOnly } from "../lib/domain.mjs";
import { requirePermission, getRoleRank } from "../lib/rbac.mjs";

export function pageOptions(params) {
  const page = Number(params.get("page") || 1),
    limit = Number(params.get("limit") || 20);
  assert(
    Number.isSafeInteger(page) &&
      page > 0 &&
      page <= 1000000 &&
      Number.isInteger(limit) &&
      limit > 0 &&
      limit <= 100,
    400,
    "VALIDATION_ERROR",
    "Invalid page or limit (maximum 100).",
  );
  return { page, limit };
}
const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function leavePipeline(actor, params) {
  const mine = params.get("mine") === "true" || actor.role === "employee";
  if (!mine) requirePermission(actor, "leave.review");
  const match = { organizationId: actor.organizationId };
  if (mine) match.employeeId = actor.uid;
  else {
    match.employeeId = { $ne: actor.uid };
    match.$and = [{ employeeId: { $ne: actor.uid } }];
  }
  for (const field of ["employeeId", "leaveTypeCode"])
    if (params.get(field)) {
      if (field === "employeeId" && mine)
        assert(
          params.get(field) === actor.uid,
          403,
          "FORBIDDEN",
          "Only your personal requests are accessible.",
        );
      match[field] = params.get(field);
    }
  if (params.get("from")) {
    dateOnly(params.get("from"));
    match.leaveEndDate = { $gte: params.get("from") };
  }
  if (params.get("to")) {
    dateOnly(params.get("to"));
    match.leaveStartDate = { $lte: params.get("to") };
  }
  const eligible = {};
  if (!mine) {
    eligible["requester.role"] = {
      $in: ["employee", "manager"].filter(
        (role) => getRoleRank(role) < getRoleRank(actor.role),
      ),
    };
    eligible["requester.active"] = true;
  }
  if (params.get("requesterRole")) {
    assert(
      actor.role === "admin" &&
        ["employee", "manager", "admin"].includes(params.get("requesterRole")),
      403,
      "FORBIDDEN",
      "Role filtering requires Super Admin access.",
    );
    eligible["requester.role"] = {
      $in: [params.get("requesterRole")].filter(
        (role) => mine || getRoleRank(role) < getRoleRank(actor.role),
      ),
    };
  }
  if (params.get("departmentId"))
    eligible["requester.departmentId"] = params.get("departmentId");
  if (params.get("search")) {
    assert(
      params.get("search").length <= 100,
      400,
      "VALIDATION_ERROR",
      "Search is too long.",
    );
    eligible["requester.name"] = {
      $regex: literal(params.get("search")),
      $options: "i",
    };
  }
  return [
    { $match: match },
    {
      $lookup: {
        from: "employees",
        let: { owner: "$employeeId", org: "$organizationId" },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$recordId", "$$owner"] },
                  { $eq: ["$organizationId", "$$org"] },
                ],
              },
            },
          },
          {
            $project: { role: 1, name: 1, departmentId: 1, active: 1, uid: 1 },
          },
        ],
        as: "requester",
      },
    },
    { $unwind: "$requester" },
    { $match: eligible },
  ];
}
export async function queryLeaveRequests(actor, params) {
  actor = await currentActor(actor);
  const { page, limit } = pageOptions(params);
  const pipeline = leavePipeline(actor, params);
  const status = params.get("status");
  assert(
    !status ||
      ["PENDING", "APPROVED", "REJECTED", "CANCELLED"].includes(status),
    400,
    "VALIDATION_ERROR",
    "Invalid leave status.",
  );
  const sortField = params.get("sort") || "createdAt";
  assert(
    ["createdAt", "leaveStartDate", "days", "employeeName"].includes(sortField),
    400,
    "VALIDATION_ERROR",
    "Invalid sort field.",
  );
  assert(
    !params.get("direction") ||
      ["asc", "desc"].includes(params.get("direction")),
    400,
    "VALIDATION_ERROR",
    "Invalid sort direction.",
  );
  const filtered = status ? [{ $match: { status } }] : [];
  const [result] = await actor.db.models.leaveRequests
    .aggregate([
      ...pipeline,
      {
        $facet: {
          items: [
            ...filtered,
            {
              $sort: {
                [sortField === "employeeName" ? "requester.name" : sortField]:
                  params.get("direction") === "asc" ? 1 : -1,
                _id: 1,
              },
            },
            { $skip: (page - 1) * limit },
            { $limit: limit },
          ],
          count: [...filtered, { $count: "total" }],
          summary: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          onLeave: [
            {
              $match: {
                status: "APPROVED",
                chargedDates: params.get("today") || "",
              },
            },
            { $group: { _id: "$employeeId" } },
            { $count: "total" },
          ],
        },
      },
    ])
    .exec();
  const totalCount = result.count[0]?.total || 0;
  return {
    items: result.items.map(({ _id, recordId, requester, ...row }) => ({
      ...row,
      id: recordId,
      _id: recordId,
      requesterRole: requester.role,
      employeeName: requester.name,
      currentDepartmentId: requester.departmentId,
    })),
    totalCount,
    totalPages: Math.ceil(totalCount / limit),
    currentPage: page,
    summary: Object.fromEntries(result.summary.map((s) => [s._id, s.count])),
    onLeaveToday: result.onLeave[0]?.total || 0,
  };
}
export async function rangeRequests(
  actor,
  start,
  end,
  statuses = ["PENDING", "APPROVED"],
) {
  return actor.db.models.leaveRequests
    .find({
      organizationId: actor.organizationId,
      status: { $in: statuses },
      leaveStartDate: { $lte: end },
      leaveEndDate: { $gte: start },
    })
    .select(
      "recordId employeeId departmentId status chargedDates leaveStartDate leaveEndDate",
    )
    .lean()
    .exec();
}
