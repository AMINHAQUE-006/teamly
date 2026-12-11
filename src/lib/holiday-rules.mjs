import { calculateDays, datesBetween, dateOnly } from "./domain.mjs";
export const holidayScope = (h) =>
  h.scope || (h.calendarId ? "calendar" : "organization");
export function holidayApplies(h, employee) {
  const scope = holidayScope(h);
  return (
    h.active !== false &&
    (scope === "organization" ||
      (scope === "calendar" && h.calendarId === employee.workCalendarId) ||
      (scope === "departments" &&
        h.departmentIds?.includes(employee.departmentId)))
  );
}
export function leaveImpact(start, end, weekdays, holidays, employee) {
  const calendarDates = datesBetween(start, end);
  const applicableHolidays = holidays.filter(
    (h) =>
      h.category !== "optional" &&
      holidayApplies(h, employee) &&
      h.date >= start &&
      h.date <= end,
  );
  const nonWorkingDates = calendarDates.filter(
    (day) => !weekdays.includes(dateOnly(day).getUTCDay()),
  );
  const chargedDates = calculateDays(
    start,
    end,
    weekdays,
    applicableHolidays.map((h) => h.date),
  );
  return {
    calendarDays: calendarDates.length,
    nonWorkingDates,
    applicableHolidays: applicableHolidays.map((h) => ({
      name: h.name,
      date: h.date,
      category: h.category || "company",
    })),
    chargedDates,
    days: chargedDates.length,
  };
}
