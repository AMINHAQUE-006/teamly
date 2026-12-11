import "server-only";
import { AppError, assert, assertMembership } from "../lib/domain.mjs";
export async function authenticateIdentity(request, { auth, getDatabase }) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (.+)$/)?.[1];
  assert(token, 401, "UNAUTHENTICATED", "Sign in to continue.");
  let decoded;
  try {
    decoded = await auth.verifyIdToken(token, true);
  } catch (error) {
    if (error.code?.startsWith("auth/"))
      throw new AppError(
        401,
        "UNAUTHENTICATED",
        "Your session expired. Sign in again.",
      );
    throw error;
  }
  const db = await getDatabase(decoded.uid);
  const membership = (
    await db.collection("users").doc(decoded.uid).get()
  ).data();
  assert(
    membership?.organizationId,
    403,
    "FORBIDDEN",
    "No Teamly membership. Contact your administrator.",
  );
  const org = db.collection("organizations").doc(membership.organizationId);
  const employee = (
    await org.collection("employees").doc(decoded.uid).get()
  ).data();
  assertMembership(membership, employee, membership.organizationId);
  assert(employee.uid === decoded.uid, 403, "FORBIDDEN", "Employee identity mapping is invalid.");
  assert(
    (await org.get()).data()?.product === "Teamly",
    403,
    "FORBIDDEN",
    "Organization is not initialized.",
  );
  return {
    uid: decoded.uid,
    ...employee,
    organizationId: membership.organizationId,
    org,
    db,
  };
}
