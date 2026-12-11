import { spawn } from "node:child_process";
import { once } from "node:events";
import { dirname, join, resolve } from "node:path";
import { MongoMemoryReplSet } from "mongodb-memory-server";
if (!process.env.npm_execpath)
  throw new Error("Run via npm run test:intelligence:integration.");
const environment = {
  ...process.env,
  FIREBASE_PROJECT_ID: "demo-teamly",
  TEAMLY_ALLOWED_FIREBASE_PROJECT_ID: "demo-teamly",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-teamly",
  NEXT_PUBLIC_FIREBASE_API_KEY: "demo-key",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "demo-teamly.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_APP_ID: "demo-app",
  NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL: "http://127.0.0.1:9099",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
  FIREBASE_CLIENT_EMAIL: "",
  FIREBASE_PRIVATE_KEY: "",
  GOOGLE_APPLICATION_CREDENTIALS: "",
  GEMINI_API_KEY: "synthetic-intelligence-key",
  GEMINI_MODEL: "gemini-2.5-flash",
  DEBUG: "",
  FIREBASE_DEBUG_MODE: "",
};
async function run(args, env) {
  const child = spawn(process.execPath, args, { stdio: "inherit", env });
  const [code] = await once(child, "exit");
  if (code !== 0)
    throw new Error(`Isolated integration child failed (${code}).`);
}
const replica = await MongoMemoryReplSet.create({
  binary: {
    downloadDir:
      process.env.MONGOMS_DOWNLOAD_DIR ||
      resolve(".tool-cache/mongodb-binaries"),
  },
  instanceOpts: [{ launchTimeout: 60000 }],
  replSet: { count: 1, storageEngine: "wiredTiger" },
});
try {
  environment.MONGODB_URI = replica.getUri();
  environment.MONGODB_DB_NAME = "teamly_intelligence_rest_test";
  await run(["node_modules/next/dist/bin/next", "build"], environment);
  await run(
    [
      join(dirname(process.env.npm_execpath), "npx-cli.js"),
      "--yes",
      "firebase-tools@14.27.0",
      "emulators:exec",
      "--project",
      "demo-teamly",
      "--only",
      "auth",
      `node --conditions=react-server scripts/intelligence-integration.mjs${process.argv.includes("--preview") ? " --preview" : ""}`,
    ],
    environment,
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await replica.stop();
}
