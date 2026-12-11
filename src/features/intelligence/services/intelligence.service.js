import "server-only";
import { assert, todayIn, AppError } from "../../../lib/domain.mjs";
import { currentActor } from "../../../services/authorization.mjs";
import { requireIntelligence } from "../lib/permissions.mjs";
import { candidateNames, sanitizePrompt } from "../lib/sanitize-prompt.mjs";
import { resolveDates } from "../lib/date-resolver.mjs";
import { enforceRateLimit } from "../lib/rate-limit.mjs";
import { signContinuation, verifyContinuation } from "../lib/continuation.mjs";
import { requestSchema } from "../schemas/request.schema.mjs";
import { querySchema } from "../schemas/query.schema.mjs";
import { planQuery } from "./gemini.service.mjs";
import { executeQuery } from "./query-executor.js";
import { clarification, formatResponse } from "./response-formatter.mjs";

export async function refreshActor(actor) {
  const membership = (
    await actor.db.collection("users").doc(actor.uid).get()
  ).data();
  assert(
    membership?.organizationId === actor.organizationId,
    403,
    "AI_FORBIDDEN",
    "Organization membership has changed. Sign in again.",
  );
  const trusted = await currentActor(actor);
  requireIntelligence(trusted);
  const organization = (await actor.org.get()).data();
  assert(
    organization?.product === "Teamly",
    403,
    "AI_FORBIDDEN",
    "An initialized Teamly organization is required.",
  );
  return { actor: trusted, settings: organization };
}
export async function loadEntities(actor, prompt) {
  const candidates = candidateNames(prompt);
  if (!candidates.length) return [];
  const filter = {
    organizationId: actor.organizationId,
    name: { $in: candidates },
  };
  const [employees, departments, types] = await Promise.all([
    actor.db.models.employees
      .find(filter)
      .select("recordId name")
      .limit(31)
      .lean(),
    actor.db.models.departments
      .find(filter)
      .select("recordId name")
      .limit(31)
      .lean(),
    actor.db.models.leaveTypes
      .find({
        organizationId: actor.organizationId,
        $or: [{ name: { $in: candidates } }, { code: { $in: candidates } }],
      })
      .select("recordId name code")
      .limit(31)
      .lean(),
  ]);
  assert(
    [employees, departments, types].every((rows) => rows.length <= 30),
    400,
    "AI_ENTITY_AMBIGUOUS",
    "Please narrow the names in your question.",
  );
  return [
    ...employees.map((e) => ({ kind: "EMP", id: e.recordId, name: e.name })),
    ...departments.map((d) => ({ kind: "DEPT", id: d.recordId, name: d.name })),
    ...types.flatMap((t) => [
      { kind: "TYPE", id: t.recordId, name: t.name },
      ...(t.code.toLowerCase() !== t.name.toLowerCase()
        ? [{ kind: "TYPE", id: t.recordId, name: t.code }]
        : []),
    ]),
  ];
}
export function createIntelligenceService({
  planner = planQuery,
  executor = executeQuery,
  refresh = refreshActor,
  entityLoader = loadEntities,
  rateLimit = enforceRateLimit,
  clock = () => new Date(),
} = {}) {
  return async function queryIntelligence(actor, input, { signal } = {}) {
    const parsed = requestSchema.safeParse(input);
    assert(
      parsed.success,
      400,
      "VALIDATION_ERROR",
      "Provide one workforce question or a valid result-page continuation.",
    );
    const request = parsed.data;
    let fresh = await refresh(actor);
    requireIntelligence(fresh.actor);
    await rateLimit(fresh.actor);
    let state;
    if (request.continuation)
      state = verifyContinuation(request.continuation, fresh.actor, +clock());
    else {
      const entities = await entityLoader(fresh.actor, request.prompt);
      const sanitized = sanitizePrompt(request.prompt, entities);
      const rawPlan = await planner(
        {
          question: sanitized.question,
          references: sanitized.references.map(({ token, kind }) => ({
            token,
            kind,
          })),
          today: todayIn(fresh.settings.timeZone, clock()),
          timeZone: fresh.settings.timeZone,
        },
        { signal },
      );
      const plan = querySchema.safeParse(rawPlan);
      assert(
        plan.success,
        502,
        "AI_RESPONSE_INVALID",
        "The planner returned an unsupported query. Please rephrase your question.",
      );
      if (plan.data.domain === "unsupported") return clarification();
      state = {
        plan: plan.data,
        references: sanitized.references,
        dateContext: resolveDates(
          plan.data.filters,
          fresh.settings.timeZone,
          clock(),
        ),
      };
    }
    if (signal?.aborted)
      throw new AppError(499, "AI_CANCELLED", "Request cancelled.");
    // Recheck membership/roles after external latency and again before returning private results.
    fresh = await refresh(fresh.actor);
    const result = await executor(
      fresh.actor,
      state.plan,
      state.references,
      state.dateContext,
      request.page,
    );
    const verified = await refresh(fresh.actor);
    assert(
      verified.actor.role === fresh.actor.role &&
        verified.actor.organizationId === fresh.actor.organizationId,
      403,
      "AI_ACCESS_CHANGED",
      "Your access changed. Ask the question again.",
    );
    const continuation = signContinuation(
      verified.actor,
      state.plan,
      state.references,
      state.dateContext,
      +clock(),
    );
    return formatResponse(result, continuation);
  };
}
export const queryIntelligence = createIntelligenceService();
