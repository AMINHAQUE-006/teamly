import { multipart } from "./multipart";
import "server-only";
import { z } from "zod";
import { queryLeaveRequests } from "@/repositories/leave-queries.mjs";
import {
  canReviewLeave,
  requirePermission,
  hasPermission,
  canManageBalance,
} from "@/lib/rbac.mjs";
import {
  queryHolidays,
  getHoliday,
  saveHoliday,
} from "@/services/holiday.service";
import { todayIn } from "@/lib/domain.mjs";
import { assert } from "@/lib/domain.mjs";
import { body, get, id, list, now, paginate, requireAdmin } from "./server";
import * as schema from "@/lib/validation/schemas";
import {
  createEmployee,
  publicEmployees,
  saveDepartment,
  updateEmployee,
} from "@/services/employee.service";
import {
  actOnLeave,
  adjustBalance,
  editLeave,
  initializeBalance,
  submitLeave,
  previewLeave,
} from "@/services/leave.service";
import { dashboard, getAvailability } from "@/services/availability.service";
import {
  deleteFile,
  readFile,
  replaceFile,
  uploadFile,
} from "@/services/storage.service";

export async function dispatch(request, actor, path) {
  const method = request.method,
    route = path.join("/"),
    params = new URL(request.url).searchParams;
  if (path[0] === "employees")
    requirePermission(
      actor,
      method === "GET"
        ? "employees.view"
        : method === "POST"
          ? "employees.create"
          : "employees.modify",
    );
  if (path[0] === "departments" && method !== "GET")
    requirePermission(actor, "departments.manage");
  if (path[0] === "leave" && path[1] === "types" && method !== "GET")
    requirePermission(actor, "leaveTypes.manage");
  if (path[0] === "leave" && path[1] === "balances" && method !== "GET")
    requirePermission(actor, "balances.manage");
  const is = (verb, value) => method === verb && route === value;
  if (is("GET", "me"))
    return {
      ...(await get(actor.org.collection("employees"), actor.uid)),
      organizationId: actor.organizationId,
    };
  if (is("PATCH", "me")) {
    const patch = await body(request, schema.profileSchema);
    await actor.org
      .collection("employees")
      .doc(actor.uid)
      .update({ ...patch, updatedAt: now() });
    return get(actor.org.collection("employees"), actor.uid);
  }
  if (is("GET", "settings")) {
    const org = (await actor.org.get()).data();
    return {
      name: org.name,
      timeZone: org.timeZone,
      workingDays: org.workingDays,
      logoFileId: org.logoFileId || null,
    };
  }
  if (is("PATCH", "settings")) {
    requireAdmin(actor);
    const values = await body(request, schema.settingsSchema);
    await actor.org.update({ ...values, updatedAt: now() });
    return values;
  }
  if (is("GET", "employees")) {
    let rows = await publicEmployees(actor);
    if (params.has("search")) {
      const search = params.get("search").toLowerCase();
      rows = rows.filter((e) =>
        `${e.name} ${e.email} ${e.id}`.toLowerCase().includes(search),
      );
    }
    if (params.has("departmentId"))
      rows = rows.filter((e) => e.departmentId === params.get("departmentId"));
    if (params.has("active"))
      rows = rows.filter((e) => e.active === (params.get("active") === "true"));
    return paginate(
      rows.sort((a, b) => a.name.localeCompare(b.name)),
      params,
    );
  }
  if (is("POST", "employees"))
    return createEmployee(actor, await body(request, schema.employeeSchema));
  if (path[0] === "employees" && path.length === 2) {
    if (method === "GET") {
      const rows = await publicEmployees(actor);
      const row = rows.find((e) => e.id === id(path[1]));
      assert(row, 404, "NOT_FOUND", "Employee not found.");
      return row;
    }
    if (method === "PATCH")
      return updateEmployee(
        actor,
        path[1],
        await body(request, schema.employeePatch),
      );
    if (method === "DELETE")
      return updateEmployee(actor, path[1], { active: false });
  }
  if (is("GET", "departments"))
    return list(actor.org.collection("departments"));
  if (is("POST", "departments"))
    return saveDepartment(
      actor,
      null,
      await body(request, schema.departmentSchema),
    );
  if (path[0] === "departments" && path.length === 2) {
    if (method === "GET")
      return get(actor.org.collection("departments"), path[1]);
    if (method === "PATCH")
      return saveDepartment(
        actor,
        path[1],
        await body(request, schema.departmentPatch),
      );
    if (method === "DELETE") return saveDepartment(actor, path[1], {}, true);
  }
  if (is("GET", "leave/types")) return list(actor.org.collection("leaveTypes"));
  if (is("POST", "leave/types")) {
    requirePermission(actor, "leaveTypes.manage");
    const values = await body(request, schema.leaveTypeSchema);
    await actor.org
      .collection("leaveTypes")
      .doc(values.code)
      .create({ ...values, createdAt: now() });
    return get(actor.org.collection("leaveTypes"), values.code);
  }
  if (
    path[0] === "leave" &&
    path[1] === "types" &&
    path.length === 3 &&
    ["PATCH", "DELETE"].includes(method)
  ) {
    requirePermission(actor, "leaveTypes.manage");
    const ref = actor.org.collection("leaveTypes").doc(id(path[2]));
    const values =
      method === "DELETE"
        ? { active: false }
        : await body(request, schema.leaveTypePatch);
    await get(actor.org.collection("leaveTypes"), path[2]);
    await ref.update({ ...values, updatedAt: now() });
    return get(actor.org.collection("leaveTypes"), path[2]);
  }
  if (is("GET", "leave/requests")) {
    const settings = (await actor.org.get()).data();
    params.set("today", todayIn(settings.timeZone));
    const result = await queryLeaveRequests(actor, params);
    result.items = result.items.map((r) =>
      withActions(
        actor,
        r,
        {
          uid: r.employeeId,
          role: r.requesterRole,
          organizationId: actor.organizationId,
          active: true,
        },
        params.get("today"),
      ),
    );
    return result;
  }
  if (is("POST", "leave/preview"))
    return previewLeave(actor, await body(request, schema.leavePreviewSchema));
  if (is("POST", "leave/requests"))
    return submitLeave(actor, await body(request, schema.leaveSchema));
  if (path[0] === "leave" && path[1] === "requests" && path.length === 3) {
    if (method === "GET") {
      const row = await get(actor.org.collection("leaveRequests"), path[2]);
      const requester = await get(
        actor.org.collection("employees"),
        row.employeeId,
      );
      assert(
        row.employeeId === actor.uid || canReviewLeave(actor, requester),
        403,
        "FORBIDDEN",
        "Request is outside your authorized scope.",
      );
      const settings = (await actor.org.get()).data();
      const department = requester.departmentId
        ? await actor.org
            .collection("departments")
            .doc(requester.departmentId)
            .get()
        : null;
      const balance = await actor.org
        .collection("leaveBalances")
        .doc(`${row.employeeId}_${row.year}`)
        .get();
      return {
        ...withActions(actor, row, requester, todayIn(settings.timeZone)),
        requesterRole: requester.role,
        departmentName: department?.data()?.name || "Unassigned",
        designation: requester.designation || "",
        balance:
          balance
            .data()
            ?.leaves.find((l) => l.leaveTypeCode === row.leaveTypeCode) || null,
      };
    }
    if (method === "PATCH")
      return editLeave(
        actor,
        path[2],
        await body(request, schema.reasonSchema),
      );
  }
  if (
    path[0] === "leave" &&
    path[1] === "requests" &&
    path.length === 4 &&
    method === "POST" &&
    ["approve", "reject", "cancel"].includes(path[3])
  ) {
    const values = await body(request, schema.actionSchema);
    assert(
      path[3] !== "reject" || values.remarks.length > 0,
      400,
      "VALIDATION_ERROR",
      "Provide rejection remarks.",
    );
    return actOnLeave(actor, path[2], path[3], values.remarks);
  }
  if (is("GET", "leave/balances")) {
    const year = Number(params.get("year") || new Date().getUTCFullYear());
    assert(
      Number.isInteger(year) && year >= 2000 && year <= 2200,
      400,
      "VALIDATION_ERROR",
      "Invalid year.",
    );
    const uid = hasPermission(actor, "balances.manage")
      ? params.get("employeeId")
      : actor.uid;
    if (uid && uid !== actor.uid && actor.role === "manager")
      assert(
        canManageBalance(
          actor,
          await get(actor.org.collection("employees"), id(uid)),
        ),
        403,
        "FORBIDDEN",
        "Allocation is outside your scope.",
      );
    let query = actor.org.collection("leaveBalances");
    if (uid) query = query.where("employeeId", "==", id(uid));
    query = query.where("year", "==", year);
    const rows = await list(query);
    if (actor.role !== "manager" || uid) return rows;
    const employees = await publicEmployees(actor);
    const eligible = new Set(
      employees.filter((e) => canManageBalance(actor, e)).map((e) => e.id),
    );
    return rows.filter(
      (b) => eligible.has(b.employeeId) || b.employeeId === actor.uid,
    );
  }
  if (is("POST", "leave/balances")) {
    const values = await body(
      request,
      z.object({ employeeId: z.string(), year: z.number().int() }).strict(),
    );
    return initializeBalance(actor, values.employeeId, values.year);
  }
  if (
    path[0] === "leave" &&
    path[1] === "balances" &&
    path.length === 3 &&
    method === "PATCH"
  )
    return adjustBalance(
      actor,
      path[2],
      await body(request, schema.balanceSchema),
    );
  if (is("GET", "audit-logs")) {
    requirePermission(actor, "audit.view");
    const { pageOptions } = await import("@/repositories/leave-queries.mjs");
    const { page, limit } = pageOptions(params),
      filter = { organizationId: actor.organizationId };
    const [rows, totalCount] = await Promise.all([
      actor.db.models.auditLogs
        .find(filter)
        .sort({ createdAt: -1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      actor.db.models.auditLogs.countDocuments(filter),
    ]);
    return {
      items: rows.map(({ _id, recordId, ...r }) => ({ ...r, id: recordId })),
      totalCount,
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page,
    };
  }
  if (is("GET", "work-calendars"))
    return list(actor.org.collection("workCalendars"));
  if (is("GET", "holidays")) return queryHolidays(actor, params);
  if (is("POST", "holidays"))
    return saveHoliday(actor, null, await body(request, schema.holidaySchema));
  if (path[0] === "holidays" && path.length === 2) {
    if (method === "GET") return getHoliday(actor, path[1]);
    if (method === "PATCH")
      return saveHoliday(
        actor,
        path[1],
        await body(request, schema.holidayPatch),
      );
    if (method === "DELETE") return saveHoliday(actor, path[1], {}, true);
  }
  if (is("GET", "availability")) return getAvailability(actor, params);
  if (is("GET", "availability/conflicts"))
    return (await getAvailability(actor, params)).filter((row) => row.conflict);
  if (is("GET", "dashboard")) return dashboard(actor);
  if (is("GET", "notifications")) {
    const rows = (await list(actor.org.collection("notifications"))).filter(
      (n) =>
        n.recipientId === actor.uid ||
        (actor.role === "admin" && n.audience.startsWith("admins")),
    );
    return paginate(
      rows
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((n) => ({
          ...n,
          isRead: n.readBy.includes(actor.uid),
          readBy: undefined,
        })),
      params,
    );
  }
  if (path[0] === "notifications" && path.length === 2 && method === "PATCH") {
    await body(request, z.object({ read: z.literal(true) }).strict());
    const row = await get(actor.org.collection("notifications"), path[1]);
    assert(
      row.recipientId === actor.uid ||
        (actor.role === "admin" && row.audience.startsWith("admins")),
      403,
      "FORBIDDEN",
      "Notification belongs to another user.",
    );
    await actor.db.runTransaction(async (tx) => {
      const ref = actor.org.collection("notifications").doc(id(path[1]));
      const current = await tx.get(ref);
      assert(current.exists, 404, "NOT_FOUND", "Notification not found.");
      tx.update(ref, {
        readBy: [...new Set([...current.data().readBy, actor.uid])],
      });
    });
    return { id: path[1], isRead: true };
  }
  if (is("GET", "files")) {
    let query = actor.org.collection("files");
    if (params.get("requestId")) {
      const row = await get(
        actor.org.collection("leaveRequests"),
        id(params.get("requestId")),
      );
      const requester = await get(
        actor.org.collection("employees"),
        row.employeeId,
      );
      assert(
        row.employeeId === actor.uid || canReviewLeave(actor, requester),
        403,
        "FORBIDDEN",
        "Request is outside your authorized scope.",
      );
      query = query.where("requestId", "==", row.id);
    } else if (actor.role !== "admin")
      query = query.where("ownerId", "==", actor.uid);
    const files = (await list(query)).filter(
      (file) => !file.state || file.state === "ready",
    );
    const visible = [];
    for (const file of files) {
      if (
        ["attachments", "medical"].includes(file.purpose) &&
        file.ownerId !== actor.uid
      ) {
        const owner = await actor.org
          .collection("employees")
          .doc(file.ownerId)
          .get();
        if (!canReviewLeave(actor, owner.data())) continue;
      }
      visible.push(file);
    }
    return visible;
  }
  if (is("POST", "files")) return uploadFile(actor, await multipart(request));
  if (path[0] === "files" && path.length === 2) {
    if (method === "GET")
      return readFile(actor, path[1], params.get("metadata") === "true");
    if (method === "PATCH")
      return replaceFile(actor, path[1], await multipart(request));
    if (method === "DELETE") return deleteFile(actor, path[1]);
  }
  assert(false, 404, "NOT_FOUND", "Endpoint or method not found.");
}

function withActions(actor, request, requester, today) {
  return {
    ...request,
    actions: {
      approve: request.status === "PENDING" && canReviewLeave(actor, requester),
      reject: request.status === "PENDING" && canReviewLeave(actor, requester),
      edit: request.employeeId === actor.uid && request.status === "PENDING",
      cancel:
        request.employeeId === actor.uid &&
        (request.status === "PENDING" ||
          (request.status === "APPROVED" && request.leaveStartDate > today)),
    },
  };
}
