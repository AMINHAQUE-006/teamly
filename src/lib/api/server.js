import "server-only";
import { adminAuth } from "../../firebase/server.js";
import { database } from "../../repositories/database.mjs";
import { authenticateIdentity } from "../../services/authentication.mjs";
import { AppError, assert } from "../domain.mjs";

export const authenticate = (request) => authenticateIdentity(request, { auth: { verifyIdToken: (...args) => adminAuth().verifyIdToken(...args) }, getDatabase: database });
export const requireAdmin = (actor) =>
  assert(
    actor.role === "admin",
    403,
    "FORBIDDEN",
    "Administrator access required.",
  );
export function id(value) {
  assert(
    typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value),
    400,
    "VALIDATION_ERROR",
    "Invalid resource identifier.",
  );
  return value;
}
export async function body(request, schema) {
  assert(
    Number(request.headers.get("content-length") || 0) <= 32768,
    413,
    "PAYLOAD_TOO_LARGE",
    "Request body is too large.",
  );
  let value;
  try {
    const text = await request.text();
    assert(
      text.length <= 32768,
      413,
      "PAYLOAD_TOO_LARGE",
      "Request body is too large.",
    );
    value = JSON.parse(text);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(400, "VALIDATION_ERROR", "Invalid JSON body.");
  }
  const parsed = schema.safeParse(value);
  assert(
    parsed.success,
    400,
    "VALIDATION_ERROR",
    parsed.error?.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ") || "Invalid input.",
  );
  return parsed.data;
}
export const serialize = (doc) => ({ ...doc.data(), id: doc.id, _id: doc.id });
export async function list(collection) {
  const result = await collection.limit(5001).get();
  assert(
    result.size <= 5000,
    409,
    "MVP_CAPACITY",
    "This organization exceeds the MVP query limit. Contact the operator.",
  );
  return result.docs.map(serialize);
}
export async function get(collection, value) {
  const doc = await collection.doc(id(value)).get();
  assert(doc.exists, 404, "NOT_FOUND", "Resource not found.");
  return serialize(doc);
}
export function paginate(rows, params) {
  const page = Number(params.get("page") || 1),
    limit = Number(params.get("limit") || 20);
  assert(
    Number.isInteger(page) &&
      page > 0 &&
      Number.isInteger(limit) &&
      limit > 0 &&
      limit <= 100,
    400,
    "VALIDATION_ERROR",
    "Invalid page or limit (maximum 100).",
  );
  return {
    items: rows.slice((page - 1) * limit, page * limit),
    totalCount: rows.length,
    totalPages: Math.ceil(rows.length / limit),
    currentPage: page,
  };
}
export const now = () => new Date().toISOString();
export function errorResponse(error) {
  const known = error instanceof AppError;
  const conflict =
    [11000, 112, 251, "ABORTED", "aborted"].includes(error.code) ||
    error.code === "auth/email-already-exists" ||
    error.code === "auth/uid-already-exists";
  if (!known && !conflict)
    console.error("Teamly API failure", {
      code: error.code || "INTERNAL_ERROR",
    });
  return Response.json(
    {
      success: false,
      error: {
        code: known ? error.code : conflict ? "CONFLICT" : "INTERNAL_ERROR",
        message: known
          ? error.message
          : conflict
            ? "Resource or transaction conflict. Refresh and retry."
            : "Service unavailable. Check server configuration or try again.",
      },
    },
    {
      status: known ? error.status : conflict ? 409 : 500,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
