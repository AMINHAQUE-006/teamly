export const INTELLIGENCE = Object.freeze({
  promptLimit: 600,
  pageSize: 20,
  maxPageSize: 50,
  maxPages: 200,
  timeoutMs: 20000,
  maxOutputTokens: 2048,
  dateLimit: 93,
  continuationSeconds: 600,
});
export const SUGGESTED_PROMPTS = [
  "Who is on leave today?",
  "How many active employees do we have?",
  "Compare employee counts by department",
  "Show pending leave requests",
  "What holidays are coming up?",
  "Show next week's staffing conflicts",
  "Summarize remaining leave balances",
];
export const DOMAIN_OPERATIONS = Object.freeze({
  employees: ["list", "count", "summary"],
  leaves: ["list", "count", "summary", "on_leave"],
  departments: ["list", "summary", "compare"],
  holidays: ["list", "count"],
  availability: ["list", "summary", "compare", "conflicts"],
  balances: ["list", "summary"],
  unsupported: ["clarify"],
});
