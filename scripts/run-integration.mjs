import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { once } from "node:events";
import { resolve } from "node:path";
import { MongoMemoryReplSet } from "mongodb-memory-server";
if (!process.env.npm_execpath)
  throw new Error("Run this script through npm run test:integration.");
const replica = await MongoMemoryReplSet.create({
  binary: { downloadDir: resolve(".tool-cache/mongodb-binaries") },
  instanceOpts: [{ launchTimeout: 60000 }], replSet: { count: 1, storageEngine: "wiredTiger" },
});
// Firebase CLI debug mode can log child environments; never inherit it.
try {
const child = spawn(
  process.execPath,
  [
    join(dirname(process.env.npm_execpath), "npx-cli.js"),
    "--yes",
    "firebase-tools@14.27.0",
    "emulators:exec",
    "--project",
    "demo-teamly",
    "--only",
    "auth",
    "node --conditions=react-server scripts/integration.mjs",
  ],
  {
    stdio: "inherit",
    env: { ...process.env, MONGODB_URI: replica.getUri(), MONGODB_DB_NAME: "teamly_api_test", DEBUG: "", FIREBASE_DEBUG_MODE: "" },
  },
);
const [code] = await once(child, "exit");
process.exitCode = code ?? 1;
} finally { await replica.stop(); }
