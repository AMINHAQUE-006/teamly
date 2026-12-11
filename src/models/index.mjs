import { organizationSchema } from "./organization.mjs";
import {
  userSchema,
  membershipSchema,
  employeeSchema,
  departmentSchema,
} from "./identity.mjs";
import {
  leaveTypeSchema,
  leaveRequestSchema,
  leaveBalanceSchema,
} from "./leave.mjs";
import { holidaySchema, workCalendarSchema } from "./calendar.mjs";
import { fileSchema, fileCleanupSchema } from "./storage.mjs";
import { notificationSchema, auditLogSchema } from "./events.mjs";

export const schemas = {
  organizations: organizationSchema,
  users: userSchema,
  memberships: membershipSchema,
  employees: employeeSchema,
  departments: departmentSchema,
  leaveTypes: leaveTypeSchema,
  leaveRequests: leaveRequestSchema,
  leaveBalances: leaveBalanceSchema,
  holidays: holidaySchema,
  workCalendars: workCalendarSchema,
  notifications: notificationSchema,
  files: fileSchema,
  fileCleanup: fileCleanupSchema,
  auditLogs: auditLogSchema,
};
export function modelsFor(connection) {
  return Object.fromEntries(
    Object.entries(schemas).map(([collection, definition]) => [
      collection,
      connection.models[collection] ||
        connection.model(collection, definition, collection),
    ]),
  );
}
// Add missing indexes only. Never drop production indexes as syncIndexes() can.
export async function ensureIndexes(connection) {
  for (const model of Object.values(modelsFor(connection)))
    await model.createIndexes();
}
