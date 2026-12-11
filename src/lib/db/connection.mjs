import "server-only";
import mongoose from "mongoose";
import { mongoConfig } from "./config.mjs";
import { AppError } from "../domain.mjs";

const cacheKey = Symbol.for("teamly.mongo.connection");
export async function connectMongo() {
  const config = mongoConfig();
  let cached = globalThis[cacheKey];
  if (cached && (cached.uri !== config.uri || cached.databaseName !== config.databaseName))
    throw new AppError(503, "DATABASE_CONFIGURATION", "Restart the process after changing the MongoDB target.");
  if (!cached) {
    const connection = mongoose.createConnection(config.uri, {
      dbName: config.databaseName, maxPoolSize: 20, minPoolSize: 0,
      maxIdleTimeMS: 60000, serverSelectionTimeoutMS: 10000, connectTimeoutMS: 10000,
      autoIndex: false, autoCreate: false, bufferCommands: false,
    });
    cached = { ...config, connection };
    globalThis[cacheKey] = cached;
    cached.promise = connection.asPromise().catch(async () => {
      if (globalThis[cacheKey] === cached) delete globalThis[cacheKey];
      await connection.close().catch(() => {});
      throw new AppError(503, "DATABASE_UNAVAILABLE", "Unable to connect to Teamly database.");
    });
  }
  return cached.promise;
}
export async function closeMongo() {
  const cached = globalThis[cacheKey];
  delete globalThis[cacheKey];
  if (cached) { await cached.promise.catch(() => {}); await cached.connection.close(); }
}
