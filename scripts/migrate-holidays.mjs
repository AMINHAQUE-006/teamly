import { context, run } from "./environment.mjs";
import { migrateHolidays } from "../src/migrations/holidays.mjs";
await run(async () => {
  const { db, orgId } = await context();
  const apply = process.argv.includes("--apply");
  console.log(JSON.stringify(await migrateHolidays(db.connection, orgId, apply), null, 2));
});
