// Test-only transport installed by NODE_OPTIONS in the isolated integration runner.
// Production code never imports this file or exposes a test-provider switch.
if (
  process.env.FIREBASE_PROJECT_ID !== "demo-teamly" ||
  !/^mongodb:\/\/(?:127\.0\.0\.1|localhost):/.test(
    process.env.MONGODB_URI || "",
  ) ||
  process.env.GEMINI_API_KEY !== "synthetic-intelligence-key"
)
  throw new Error("Synthetic provider requires the isolated demo environment.");
const originalFetch = globalThis.fetch;
globalThis.fetch = async function (input, init) {
  const url = String(input instanceof Request ? input.url : input);
  if (new URL(url).hostname !== "generativelanguage.googleapis.com")
    return originalFetch(input, init);
  const body = JSON.parse(init?.body || "{}");
  const content = body.contents?.[0]?.parts?.[0]?.text;
  const question = content ? JSON.parse(content).question.toLowerCase() : "";
  const filters = {
    status: null,
    active: null,
    employeeRef: null,
    departmentRefs: [],
    leaveTypeRef: null,
    category: null,
    scope: "review",
    dateRange: "ALL",
    from: null,
    to: null,
    year: null,
  };
  let domain = "employees",
    operation = "count";
  if (question.includes("leave") && !question.includes("balances")) {
    domain = "leaves";
    operation = question.includes("today") ? "on_leave" : "list";
    filters.status = question.includes("pending") ? "PENDING" : "APPROVED";
    if (question.includes("today")) filters.dateRange = "TODAY";
  }
  if (question.includes("holidays")) {
    domain = "holidays";
    operation = "list";
    filters.dateRange = "UPCOMING";
  }
  if (question.includes("availability") || question.includes("staffing")) {
    domain = "availability";
    operation = "list";
    filters.dateRange = question.includes("next") ? "NEXT_WEEK" : "TODAY";
  }
  if (question.includes("balances")) {
    domain = "balances";
    operation = "summary";
  }
  if (question.includes("by department")) {
    domain = "departments";
    operation = "compare";
  }
  if (question.includes("active")) filters.active = true;
  const text = JSON.stringify({ domain, operation, filters, limit: 20 });
  return Response.json({
    candidates: [
      { content: { role: "model", parts: [{ text }] }, finishReason: "STOP" },
    ],
    usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1 },
  });
};
