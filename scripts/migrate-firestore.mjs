// Firestore is deliberately restricted to this read-only migration source.
import { writeFile } from "node:fs/promises";
import { getFirestore } from "firebase-admin/firestore";
import { getAdminApp } from "../src/firebase/admin-config.mjs";
import { context, run } from "./environment.mjs";
import { ensureIndexes } from "../src/models/index.mjs";
import { scopedCollections, planMigration, applyMigration, reconcileExtras, digest } from "../src/migrations/firestore.mjs";

await run(async () => {
  const args = process.argv.slice(2), apply = args.includes("--apply"), reconcile = args.includes("--reconcile");
  const { db, orgId } = await context();
  if (args[args.indexOf("--organization") + 1] !== orgId || !args.includes("--organization")) throw new Error("Configure an explicit matching --organization ID.");
  if (apply && (!args.includes("--source-frozen") || reconcile || args.includes("--dry-run"))) throw new Error("Configure --apply --source-frozen only after pausing source business writes; reconcile is read-only.");
  const source = getFirestore(getAdminApp());
  try {
    const read = async () => {
      const org = source.collection("organizations").doc(orgId), organization = await org.get();
      if (!organization.exists || organization.data().product !== "Teamly") throw new Error("Organization ownership conflict.");
      const rows = [{ collection: "organizations", id: orgId, data: organization.data() }];
      const collections = await org.listCollections();
      if (collections.some((c) => !scopedCollections.includes(c.id))) throw new Error("Configure mappings for unknown source collections before migration.");
      for (const name of scopedCollections) {
        // Page reads rather than loading an unbounded Firestore query response.
        let cursor;
        for (;;) {
          let query = org.collection(name).orderBy("__name__").limit(500);
          if (cursor) query = query.startAfter(cursor);
          const page = await query.get();
          for (const doc of page.docs) {
            if ((await doc.ref.listCollections()).length) throw new Error("Configure mappings for nested source collections before migration.");
            rows.push({ collection: name, id: doc.id, data: doc.data() });
          }
          if (page.size < 500) break;
          cursor = page.docs.at(-1);
        }
      }
      let membershipCursor;
      for (;;) {
        let query = source.collection("users").where("organizationId", "==", orgId).orderBy("__name__").limit(500);
        if (membershipCursor) query = query.startAfter(membershipCursor);
        const memberships = await query.get();
        for (const doc of memberships.docs) {
          if ((await doc.ref.listCollections()).length) throw new Error("Configure mappings for nested source user collections before migration.");
          rows.push({ collection: "memberships", id: doc.id, data: doc.data() });
          rows.push({ collection: "users", id: doc.id, data: { firebaseUid: doc.id } });
        }
        if (memberships.size < 500) break;
        membershipCursor = memberships.docs.at(-1);
      }
      return rows;
    };
    const rows = await read();
    let planned = await planMigration(db.connection, orgId, rows);
    const gridfs = { checked: 0, legacy: 0, issues: [] };
    const bucket = (await import("../src/lib/storage/mongodb.mjs")).mongoStorage;
    const { db: raw, bucketName } = await bucket();
    const { ObjectId } = await import("mongodb");
    for (const row of rows.filter((r) => r.collection === "files")) {
      const f = row.data;
      if (!f.gridfsId) { gridfs.legacy++; continue; }
      if (f.state && f.state !== "ready") continue;
      gridfs.checked++;
      const stored = /^[a-f0-9]{24}$/.test(f.gridfsId) ? await raw.collection(bucketName + ".files").findOne({ _id: new ObjectId(f.gridfsId) }) : null;
      if (!stored || stored.metadata?.organizationId !== orgId || stored.metadata?.logicalFileId !== row.id || stored.metadata?.ownerId !== f.ownerId || stored.length !== f.size || stored.metadata?.contentType !== f.contentType) gridfs.issues.push({ id: row.id, message: "GridFS content or ownership differs." });
    }
    if (apply && !planned.issues.length && !gridfs.issues.length) {
      await ensureIndexes(db.connection);
      await applyMigration(db.connection, orgId, planned);
      planned = await planMigration(db.connection, orgId, await read());
    }
    const counts = {};
    for (const row of rows) {
      const group = counts[row.collection] ||= { source: 0, matched: 0, missing: 0, conflict: 0, invalid: 0 };
      group.source++;
    }
    for (const item of planned.plan) counts[item.collection][item.state]++;
    for (const group of Object.values(counts)) group.invalid = group.source - group.matched - group.missing - group.conflict;
    const extras = (reconcile || apply) ? await reconcileExtras(db.connection, orgId, planned) : {};
    const report = {
      mode: apply ? "apply-and-reconcile" : reconcile ? "reconcile" : "dry-run", organizationId: orgId,
      counts, extras, issues: planned.issues, gridfs,
      sourceDigest: digest(planned.plan.map((p) => [p.collection, p.id, p.hash])),
    };
    console.log(JSON.stringify(report, null, 2));
    if (args.includes("--output")) await writeFile(args[args.indexOf("--output") + 1], JSON.stringify(report, null, 2));
    if (planned.issues.length || gridfs.issues.length || ((apply || reconcile) && (planned.plan.some((p) => p.state !== "matched") || Object.values(extras).some(Boolean)))) process.exitCode = 1;
  } finally { await source.terminate(); }
});
