import { hasPermission, ROLES } from "../../../lib/rbac.mjs";
import { assert } from "../../../lib/domain.mjs";
export const canUseIntelligence = (actor) =>
  !!actor &&
  actor.active !== false &&
  Object.hasOwn(ROLES, actor.role) &&
  ["admin", "manager"].includes(actor.role) &&
  hasPermission(actor, "dashboard.operational");
export function requireIntelligence(actor) {
  assert(
    canUseIntelligence(actor),
    403,
    "AI_FORBIDDEN",
    "Teamly Intelligence is available to Super Admin and HR / Manager accounts only.",
  );
}
