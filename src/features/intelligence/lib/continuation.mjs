import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { assert } from "../../../lib/domain.mjs";
import { querySchema } from "../schemas/query.schema.mjs";
import { INTELLIGENCE } from "../constants.mjs";
const fallbackKey = randomBytes(32);
const secret = () =>
  process.env.GEMINI_API_KEY
    ? createHmac("sha256", process.env.GEMINI_API_KEY)
        .update("teamly-intelligence-pagination-v1")
        .digest()
    : fallbackKey;
const stateSchema = z
  .object({
    version: z.literal(1),
    uid: z.string(),
    organizationId: z.string(),
    role: z.enum(["admin", "manager"]),
    expires: z.number(),
    plan: querySchema,
    references: z
      .array(
        z
          .object({
            token: z.string(),
            kind: z.enum(["EMP", "DEPT", "TYPE"]),
            id: z.string(),
          })
          .strict(),
      )
      .max(6),
    dateContext: z
      .object({
        today: z.string(),
        from: z.string().optional(),
        to: z.string().optional(),
        year: z.number(),
        timeZone: z.string(),
      })
      .strict(),
  })
  .strict();
export function signContinuation(
  actor,
  plan,
  references,
  dateContext,
  now = Date.now(),
) {
  const state = stateSchema.parse({
    version: 1,
    uid: actor.uid,
    organizationId: actor.organizationId,
    role: actor.role,
    expires: now + INTELLIGENCE.continuationSeconds * 1000,
    plan,
    references,
    dateContext,
  });
  const payload = Buffer.from(JSON.stringify(state)).toString("base64url");
  return `${payload}.${createHmac("sha256", secret()).update(payload).digest("base64url")}`;
}
export function verifyContinuation(token, actor, now = Date.now()) {
  assert(
    typeof token === "string" && token.length <= 16000,
    400,
    "AI_PAGE_EXPIRED",
    "Please ask the question again.",
  );
  const parts = token.split(".");
  const expected = createHmac("sha256", secret())
    .update(parts[0] || "")
    .digest();
  const supplied = Buffer.from(parts[1] || "", "base64url");
  assert(
    parts.length === 2 &&
      supplied.length === expected.length &&
      timingSafeEqual(expected, supplied),
    400,
    "AI_PAGE_EXPIRED",
    "This result page has expired or is invalid. Please ask again.",
  );
  let state;
  try {
    state = stateSchema.parse(
      JSON.parse(Buffer.from(parts[0], "base64url").toString()),
    );
  } catch {
    assert(false, 400, "AI_PAGE_EXPIRED", "Please ask the question again.");
  }
  assert(
    state.expires > now &&
      state.uid === actor.uid &&
      state.organizationId === actor.organizationId &&
      state.role === actor.role,
    403,
    "AI_PAGE_EXPIRED",
    "Your access or result page changed. Please ask the question again.",
  );
  return state;
}
