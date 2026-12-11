// @ts-check
import "server-only";
import { GridFSBucket } from "mongodb";
import { connectMongo, closeMongo } from "../db/connection.mjs";
import { mongoConfig } from "../db/config.mjs";
export { mongoConfig };
export async function mongoStorage() {
  const connection = await connectMongo();
  const { bucketName } = mongoConfig();
  const db = connection.db;
  return { db, bucket: new GridFSBucket(db, { bucketName }), bucketName };
}
export const closeMongoStorage = closeMongo;
