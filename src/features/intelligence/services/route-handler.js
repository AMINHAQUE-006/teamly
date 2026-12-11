import "server-only";
import { authenticate, body, errorResponse } from "../../../lib/api/server.js";
import { requestSchema } from "../schemas/request.schema.mjs";
import { requireIntelligence } from "../lib/permissions.mjs";
import { queryIntelligence } from "./intelligence.service.js";
export function createQueryHandler({
  authenticateRequest = authenticate,
  query = queryIntelligence,
} = {}) {
  return async function POST(request) {
    try {
      const actor = await authenticateRequest(request);
      requireIntelligence(actor);
      const input = await body(request, requestSchema);
      const data = await query(actor, input, { signal: request.signal });
      return Response.json(
        { success: true, data },
        {
          headers: {
            "Cache-Control": "private, no-store",
            Vary: "Authorization",
          },
        },
      );
    } catch (error) {
      const response = errorResponse(error);
      response.headers.set("Vary", "Authorization");
      if (response.status === 429) response.headers.set("Retry-After", "60");
      return response;
    }
  };
}
