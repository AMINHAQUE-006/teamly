import { INTELLIGENCE } from "../constants.mjs";
const titles = {
  employees: "Employee directory",
  leaves: "Authorized leave requests",
  departments: "Department workforce",
  holidays: "Organization holidays",
  availability: "Workforce availability",
  balances: "Authorized leave balances",
};
export function clarification() {
  return {
    type: "clarification",
    title: "Try a more specific workforce question",
    summary:
      "I can list or summarize employees, eligible leave requests, departments, holidays, workforce availability and authorized balances. Ask one complete question and include a date period when needed.",
    columns: [],
    rows: [],
    stats: [],
    pagination: null,
    notes: [],
  };
}
export function formatResponse(result, continuation) {
  const count = result.totalCount;
  const type =
    result.operation === "count"
      ? "stats"
      : result.domain === "availability"
        ? "availability"
        : "table";
  const title =
    result.operation === "on_leave"
      ? "Employees on leave"
      : result.operation === "conflicts"
        ? "Staffing conflicts"
        : titles[result.domain];
  const summary =
    result.operation === "count"
      ? `${result.stats[0]?.value || 0} records match this authorized query.`
      : `${count} authorized ${result.operation === "summary" || result.operation === "compare" ? "summary rows" : "results"} match this question.`;
  const notes = [
    "Results are read-only and calculated inside Teamly. Each question is independent.",
  ];
  if (result.domain === "leaves")
    notes.push(
      "Review scope excludes your own, peer and higher-rank requests. Personal scope contains only your requests. Charged-day totals include only the selected range when a range is specified.",
    );
  if (result.domain === "balances")
    notes.push(
      "Used or reserved days = allocated minus remaining; pending reservations are included.",
    );
  if (result.domain === "availability")
    notes.push(
      "Multiple-date totals are worker-days, not distinct employees. Non-working holidays do not create ordinary staffing conflicts.",
    );
  return {
    type,
    title,
    summary,
    columns: type === "stats" ? [] : result.columns,
    rows: type === "stats" ? [] : result.rows,
    stats: result.stats,
    pagination:
      type === "stats"
        ? null
        : {
            currentPage: result.page,
            totalCount: count,
            totalPages: Math.ceil(count / result.limit),
            pageSize: result.limit,
            continuation,
            maxPage: INTELLIGENCE.maxPages,
          },
    context: result.dateContext,
    notes,
  };
}
