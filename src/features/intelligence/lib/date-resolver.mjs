import {
  assert,
  dateOnly,
  datesBetween,
  todayIn,
} from "../../../lib/domain.mjs";
export const addDays = (day, amount) =>
  new Date(+dateOnly(day) + amount * 86400000).toISOString().slice(0, 10);
export function resolveDates(filters, timeZone, now = new Date()) {
  const today = todayIn(timeZone, now),
    year = Number(today.slice(0, 4));
  let from, to;
  const month = (offset) => {
    const date = dateOnly(today);
    return new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1),
    )
      .toISOString()
      .slice(0, 10);
  };
  const monday = addDays(today, -((dateOnly(today).getUTCDay() + 6) % 7));
  switch (filters.dateRange) {
    case "TODAY":
      from = to = today;
      break;
    case "TOMORROW":
      from = to = addDays(today, 1);
      break;
    case "THIS_WEEK":
      from = monday;
      to = addDays(monday, 6);
      break;
    case "NEXT_WEEK":
      from = addDays(monday, 7);
      to = addDays(monday, 13);
      break;
    case "THIS_MONTH":
      from = month(0);
      to = addDays(month(1), -1);
      break;
    case "LAST_MONTH":
      from = month(-1);
      to = addDays(month(0), -1);
      break;
    case "NEXT_MONTH":
      from = month(1);
      to = addDays(month(2), -1);
      break;
    case "THIS_YEAR":
      from = `${filters.year || year}-01-01`;
      to = `${filters.year || year}-12-31`;
      break;
    case "UPCOMING":
      from = today;
      to = addDays(today, 30);
      break;
    case "CUSTOM":
      from = filters.from;
      to = filters.to;
      break;
    case "ALL":
      break;
    default:
      assert(false, 400, "AI_QUERY_INVALID", "Unsupported date period.");
  }
  if (from || to) {
    dateOnly(from);
    dateOnly(to);
    assert(
      from <= to,
      400,
      "AI_QUERY_INVALID",
      "The end date must follow the start date.",
    );
    datesBetween(from, to, 366);
  }
  return {
    today,
    from,
    to,
    year: filters.year || (from ? Number(from.slice(0, 4)) : year),
    timeZone,
  };
}
