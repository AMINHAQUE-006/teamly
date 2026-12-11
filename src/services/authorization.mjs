import "server-only";
import { assert } from "../lib/domain.mjs";
export async function currentActor(actor, tx) {
  const ref = actor.org.collection("employees").doc(actor.uid);
  const snap = await (tx ? tx.get(ref) : ref.get());
  const employee = snap.data();
  assert(
    employee?.active &&
      employee.uid === actor.uid &&
      employee.organizationId === actor.organizationId,
    403,
    "FORBIDDEN",
    "Active organization membership required.",
  );
  if (tx) tx.update(ref, { revision: (employee.revision || 0) + 1 });
  return { ...actor, ...employee };
}
