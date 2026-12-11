import { parseEnv } from "node:util";
import { readFile } from "node:fs/promises";
// Explicit synthetic-only provider verification. No database or employee service imports.
import {
  getGeminiConfiguration,
  verifyConfiguredModel,
  planQuery,
} from "../src/features/intelligence/services/gemini.service.mjs";
try {
  const argument = process.argv.indexOf("--env-file");
  const environment =
    argument >= 0
      ? parseEnv(await readFile(process.argv[argument + 1], "utf8"))
      : process.env;
  const configuration = getGeminiConfiguration(environment);
  await verifyConfiguredModel({ configuration });
  const plan = await planQuery(
    {
      question: "How many active employees",
      references: [],
      today: "2026-12-11",
      timeZone: "UTC",
    },
    { configuration },
  );
  if (
    plan.domain !== "employees" ||
    plan.operation !== "count" ||
    plan.filters.active !== true
  )
    throw Object.assign(new Error(), { code: "AI_SMOKE_SEMANTICS" });
  console.log(
    `PASS: configured model ${configuration.model} is available and returned a valid synthetic employee-count query plan.`,
  );
} catch (error) {
  console.error(
    `Synthetic Gemini verification failed: ${error.code || "AI_PROVIDER_UNAVAILABLE"}. No provider diagnostics, credentials or employee data are printed.`,
  );
  process.exitCode = 1;
}
