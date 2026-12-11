import "server-only";
import { createHash } from "node:crypto";
import { AppError } from "../../../lib/domain.mjs";
const ready = new WeakMap();
export async function enforceRateLimit(actor, now = Date.now()) {
  const connection = actor.db.connection;
  const collection = connection.db.collection("intelligenceRateLimits");
  if (!ready.has(connection))
    ready.set(
      connection,
      collection
        .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
        .catch((error) => {
          ready.delete(connection);
          throw error;
        }),
    );
  try {
    await ready.get(connection);
    const window = Math.floor(now / 60000);
    for (const [scope, maximum] of [
      [`user:${actor.organizationId}:${actor.uid}`, 10],
      [`organization:${actor.organizationId}`, 60],
    ]) {
      const key = createHash("sha256")
        .update(`${scope}:${window}`)
        .digest("hex");
      try {
        await collection.findOneAndUpdate(
          { _id: key, count: { $lt: maximum } },
          {
            $inc: { count: 1 },
            $setOnInsert: { expiresAt: new Date((window + 2) * 60000) },
          },
          { upsert: true, returnDocument: "after" },
        );
      } catch (error) {
        if (error.code === 11000)
          throw new AppError(
            429,
            "AI_RATE_LIMIT",
            "Too many Intelligence questions. Try again in a minute.",
          );
        throw error;
      }
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      503,
      "AI_LIMITER_UNAVAILABLE",
      "Intelligence is temporarily unavailable. Please try again later.",
    );
  }
}
