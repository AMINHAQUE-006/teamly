import { context, run } from "./environment.mjs";
import { initializeAdministrator } from "../src/services/administrator.mjs";
await run(async () => {
  const result = await initializeAdministrator(await context());
  console.log(`Teamly administrator initialized for organization ${result.organizationId}. Existing ownership and passwords preserved. Use Forgot Password if needed.`);
});
