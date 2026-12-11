import { schema, name, dateOnly, workingDays, timeZone } from "./common.mjs";
export const holidaySchema = schema({
  name,
  date: { ...dateOnly, required: true },
  calendarId: String,
  active: Boolean,
});
holidaySchema.index(
  { organizationId: 1, date: 1, calendarId: 1 },
  { unique: true },
);
export const workCalendarSchema = schema({
  name,
  workingDays,
  timeZone,
  active: Boolean,
});
