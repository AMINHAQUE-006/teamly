import "server-only";
import { randomUUID } from "node:crypto";
import { connectMongo } from "../lib/db/connection.mjs";
import { modelsFor } from "../models/index.mjs";
import { AppError, assert } from "../lib/domain.mjs";

const validId = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(v);
const clean = (record) => {
  if (!record) return undefined;
  const { _id, recordId, ...data } = record;
  return data;
};
const snapshot = (ref, record) => ({ id: ref.id, ref, exists: !!record, data: () => clean(record) });

// This small document interface preserves service contracts during the database move.
// Every query and write below uses a Mongoose model, never a Firestore SDK.
class CollectionRepository {
  constructor(db, name, organizationId, filter = {}, count) {
    this.db = db; this.name = name; this.organizationId = organizationId;
    this.filter = filter; this.count = count;
    assert(Object.hasOwn(db.models, name), 400, "INVALID_COLLECTION", "Unknown application collection.");
    assert(organizationId || ["organizations", "memberships"].includes(name), 403, "ORGANIZATION_REQUIRED", "Organization scope is required.");
  }
  doc(id = randomUUID().replaceAll("-", "")) {
    assert(validId(id), 400, "VALIDATION_ERROR", "Invalid record identifier.");
    return new RecordRepository(this, id);
  }
  where(field, operator, value) {
    assert(operator === "==" && /^[A-Za-z][A-Za-z0-9]*$/.test(field) && !["organizationId", "recordId"].includes(field), 400, "INVALID_QUERY", "Unsupported repository filter.");
    assert(value === null || ["string", "number", "boolean"].includes(typeof value), 400, "INVALID_QUERY", "Invalid filter value.");
    return new CollectionRepository(this.db, this.name, this.organizationId, { ...this.filter, [field]: { $eq: value } }, this.count);
  }
  matching(filter) { return new CollectionRepository(this.db, this.name, this.organizationId, { ...this.filter, ...filter }, this.count); }
  limit(count) { return new CollectionRepository(this.db, this.name, this.organizationId, this.filter, count); }
  criteria() { return { ...this.filter, ...(this.organizationId && { organizationId: this.organizationId }) }; }
  async read(session) {
    const rows = await this.db.models[this.name].find(this.criteria()).sort({ _id: 1 }).limit(this.count || 5001).session(session || null).lean().exec();
    assert(this.count || rows.length <= 5000, 409, "MVP_CAPACITY", "This query exceeds the current 5000-record limit.");
    return { docs: rows.map((r) => snapshot(this.doc(r.recordId), r)), size: rows.length, empty: rows.length === 0 };
  }
  get() { return this.read(); }
}
class RecordRepository {
  constructor(collection, id) { this.parent = collection; this.id = id; this.db = collection.db; }
  get path() { return this.parent.organizationId ? `organizations/${this.parent.organizationId}/${this.parent.name}/${this.id}` : `${this.parent.name}/${this.id}`; }
  get storageId() { return this.parent.organizationId ? `${this.parent.organizationId}:${this.id}` : this.id; }
  criteria() { return { _id: this.storageId, ...(this.parent.organizationId && { organizationId: this.parent.organizationId }) }; }
  collection(name) {
    assert(this.parent.name === "organizations", 400, "INVALID_COLLECTION", "Only organizations contain scoped collections.");
    assert(!["organizations", "users", "memberships"].includes(name), 400, "INVALID_COLLECTION", "Identity collections require an explicit mapping.");
    return new CollectionRepository(this.db, name, this.id);
  }
  async read(session) { return snapshot(this, await this.db.models[this.parent.name].findOne(this.criteria()).session(session || null).lean().exec()); }
  get() { return this.read(); }
  create(data) { return this.db.runTransaction(async (tx) => { tx.create(this, data); }); }
  set(data) { return this.db.runTransaction(async (tx) => { tx.set(this, data); }); }
  update(data) { return this.db.runTransaction(async (tx) => { tx.update(this, data); }); }
  delete() { return this.db.runTransaction(async (tx) => { tx.delete(this); }); }
}
class UnitOfWork {
  constructor(db, session) { this.db = db; this.session = session; this.writes = []; this.reads = Promise.resolve(); }
  get(ref) {
    assert(ref.db === this.db, 400, "INVALID_TRANSACTION", "Repository belongs to another unit of work.");
    // Existing services can request several reads together; the session executes them serially.
    const next = this.reads.then(() => ref.read(this.session));
    this.reads = next;
    return next;
  }
  create(ref, data) { this.writes.push(["create", ref, data]); }
  set(ref, data) { this.writes.push(["set", ref, data]); }
  update(ref, data) { this.writes.push(["update", ref, data]); }
  delete(ref) { this.writes.push(["delete", ref]); }
  async flush() {
    await this.reads;
    for (const [kind, ref, data] of this.writes) {
      assert(ref.db === this.db, 400, "INVALID_TRANSACTION", "Invalid repository.");
      const name = ref.parent.name, model = this.db.models[name];
      assert(name !== "auditLogs", 403, "IMMUTABLE_AUDIT", "Audit records are append-only.");
      const old = await model.findOne(ref.criteria()).session(this.session).lean().exec();
      if (kind === "create") assert(!old, 409, "CONFLICT", "Record already exists.");
      if (kind === "update") assert(old, 404, "NOT_FOUND", "Record not found.");
      if (kind === "delete") await model.deleteOne(ref.criteria(), { session: this.session });
      else {
        const values = kind === "update" ? { ...clean(old), ...data } : { ...data };
        if (ref.parent.organizationId) assert(!values.organizationId || values.organizationId === ref.parent.organizationId, 403, "ORGANIZATION_MISMATCH", "Record belongs to another organization.");
        if (name === "organizations" && old) assert(old.primaryAdminUid === values.primaryAdminUid, 409, "PRIMARY_ADMIN", "Organization ownership cannot be overwritten.");
        if (name === "memberships") {
          assert(!old || old.organizationId === values.organizationId, 409, "CONFLICT", "User belongs to another organization.");
          values.firebaseUid = ref.id;
        }
        const normalized = new model({ ...values, _id: ref.storageId, recordId: ref.id, ...(ref.parent.organizationId && { organizationId: ref.parent.organizationId }) });
        await normalized.validate();
        const record = normalized.toObject();
        if (old) await model.replaceOne(ref.criteria(), record, { session: this.session });
        else await model.create([record], { session: this.session });
        if (name === "memberships") {
          const user = new this.db.models.users({ _id: ref.id, recordId: ref.id, firebaseUid: ref.id });
          await user.validate();
          await this.db.models.users.updateOne({ _id: ref.id }, { $setOnInsert: user.toObject() }, { upsert: true, session: this.session });
        }
      }
      const orgId = ref.parent.organizationId || (name === "organizations" ? ref.id : data?.organizationId || old?.organizationId);
      if (orgId) {
        const eventId = randomUUID().replaceAll("-", "");
        await this.db.models.auditLogs.create([{
          _id: `${orgId}:${eventId}`, recordId: eventId, organizationId: orgId,
          actorId: this.db.actorId, action: kind, resource: name, resourceId: ref.id,
          changes: Object.keys(data || {}).sort(), createdAt: new Date().toISOString(),
        }], { session: this.session });
      }
    }
  }
}
export function createDatabase(connection, actorId = "system") {
  const db = {
    connection, actorId, models: modelsFor(connection),
    collection(name) {
      // Legacy users documents were membership pointers. Identities now have their own model.
      assert(["users", "organizations"].includes(name), 403, "ORGANIZATION_REQUIRED", "Use an organization-scoped repository.");
      return new CollectionRepository(db, name === "users" ? "memberships" : name);
    },
    async runTransaction(task) {
      for (let attempt = 0; ; attempt++) {
        const session = await connection.startSession();
        try {
          return await session.withTransaction(async () => {
            const tx = new UnitOfWork(db, session);
            const result = await task(tx);
            await tx.flush();
            return result;
          }, { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" }, readPreference: "primary", timeoutMS: 30000 });
        } catch (error) {
          // Concurrent first-create attempts may surface duplicate key instead of a transient label.
          if (error.code === 11000 && attempt < 2) continue;
          if ([20, 303].includes(error.code)) throw new AppError(503, "TRANSACTIONS_REQUIRED", "Teamly requires MongoDB Atlas or a replica set with transactions.");
          throw error;
        } finally { await session.endSession(); }
      }
    },
  };
  return db;
}
export async function database(actorId) { return createDatabase(await connectMongo(), actorId); }
