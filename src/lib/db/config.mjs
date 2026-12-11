import { AppError } from "../domain.mjs";

export function mongoConfig(env = process.env) {
  const uri = env.MONGODB_URI?.trim();
  const databaseName = env.MONGODB_DB_NAME?.trim() || "teamly";
  const bucketName = env.MONGODB_BUCKET_NAME?.trim() || "teamly_files";
  if (!uri || !/^mongodb(?:\+srv)?:\/\//.test(uri))
    throw new AppError(503, "STORAGE_CONFIGURATION", "Configure MONGODB_URI for Teamly application data and files.");
  if (![databaseName, bucketName].every((v) => /^[A-Za-z0-9_-]{1,63}$/.test(v)))
    throw new AppError(503, "STORAGE_CONFIGURATION", "Invalid MongoDB database or bucket name.");
  return { uri, databaseName, bucketName };
}
