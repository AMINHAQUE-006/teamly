import { z } from "zod";
import { INTELLIGENCE } from "../constants.mjs";
export const requestSchema = z
  .object({
    prompt: z.string().trim().min(3).max(INTELLIGENCE.promptLimit).optional(),
    continuation: z.string().min(20).max(16000).optional(),
    page: z.number().int().min(1).max(INTELLIGENCE.maxPages).default(1),
  })
  .strict()
  .refine(
    (v) => Boolean(v.prompt) !== Boolean(v.continuation),
    "Provide a question or a continuation, but not both.",
  );
