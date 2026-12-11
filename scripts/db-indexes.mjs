import { context, run } from "./environment.mjs";
import { ensureIndexes } from "../src/models/index.mjs";
await run(async () => {
  const { db } = await context();
  await ensureIndexes(db.connection);
  console.log("Missing Teamly indexes created; existing indexes preserved.");
});
