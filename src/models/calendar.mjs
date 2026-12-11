import { schema, name, dateOnly, workingDays, timeZone } from "./common.mjs";
export const holidaySchema = schema({
  name,
  date: { ...dateOnly, required: true },
  calendarId: String,
  description: { type: String, maxlength: 1000 },
  category: { type: String, enum: ["public", "company", "optional"], default: "company" },
  scope: { type: String, enum: ["organization", "departments", "calendar"] },
  departmentIds: { type: [String], default: undefined },
  scopeKey: String,
  createdBy: String,
  updatedBy: String,
  active: Boolean,
});
holidaySchema.index({ organizationId: 1, date: 1, scopeKey: 1 }, { unique: true, partialFilterExpression: { scopeKey: { $type: "string" } } });
holidaySchema.index({ organizationId: 1, active: 1, date: 1, departmentIds: 1 });
holidaySchema.index({ organizationId: 1, calendarId: 1, date: 1 });
export const workCalendarSchema = schema({
  name,
  workingDays,
  timeZone,
  active: Boolean,
});
