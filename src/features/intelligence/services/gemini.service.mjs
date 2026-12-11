import "server-only";
import { GoogleGenAI } from "@google/genai";
import { AppError, assert } from "../../../lib/domain.mjs";
import { queryJsonSchema, querySchema } from "../schemas/query.schema.mjs";
import { SYSTEM_PROMPT } from "../lib/system-prompt.mjs";
import { INTELLIGENCE } from "../constants.mjs";
let cached;
export function getGeminiConfiguration(env = process.env) {
  assert(
    env.GEMINI_API_KEY?.trim(),
    503,
    "AI_NOT_CONFIGURED",
    "Teamly Intelligence is not configured. Ask your administrator to set GEMINI_API_KEY.",
  );
  const model = env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  assert(
    /^gemini-[a-z0-9.-]{1,80}$/.test(model),
    503,
    "AI_MODEL_CONFIGURATION",
    "The configured Gemini model is invalid.",
  );
  return { apiKey: env.GEMINI_API_KEY.trim(), model };
}
function clientFor(configuration) {
  if (!cached || cached.apiKey !== configuration.apiKey)
    cached = {
      apiKey: configuration.apiKey,
      client: new GoogleGenAI({
        apiKey: configuration.apiKey,
        httpOptions: {
          timeout: INTELLIGENCE.timeoutMs,
          retryOptions: { attempts: 1 },
        },
      }),
    };
  return cached.client;
}
export function providerError(error) {
  const status = Number(error.status || error.code);
  if (
    status === 400 &&
    /API_KEY_INVALID|api key not valid/i.test(error.message || "")
  )
    return new AppError(
      503,
      "AI_PROVIDER_CONFIGURATION",
      "Google rejected the configured Gemini API key. Ask your administrator to replace the server key.",
    );
  if (status === 429)
    return new AppError(
      429,
      "AI_PROVIDER_LIMIT",
      "Gemini's request quota is currently exhausted. Please try again later.",
    );
  if (status === 401 || status === 403)
    return new AppError(
      503,
      "AI_PROVIDER_CONFIGURATION",
      "Gemini access is unavailable. Ask your administrator to check the server configuration.",
    );
  if (status === 404)
    return new AppError(
      503,
      "AI_MODEL_UNAVAILABLE",
      "The configured Gemini model is unavailable. Ask your administrator to select a supported model.",
    );
  if (
    error.name === "AbortError" ||
    error.name === "TimeoutError" ||
    status === 408 ||
    status === 504
  )
    return new AppError(
      504,
      "AI_TIMEOUT",
      "The Intelligence request timed out. Please try again.",
    );
  return new AppError(
    503,
    "AI_PROVIDER_UNAVAILABLE",
    "Gemini is temporarily unavailable. Please try again later.",
  );
}
export async function verifyConfiguredModel({ client, configuration } = {}) {
  const config = configuration || getGeminiConfiguration();
  try {
    return await (client || clientFor(config)).models.get({
      model: config.model,
      config: { httpOptions: { timeout: INTELLIGENCE.timeoutMs } },
    });
  } catch (error) {
    throw providerError(error);
  }
}
export async function planQuery(
  { question, references, today, timeZone },
  { signal, client, configuration } = {},
) {
  const config = configuration || getGeminiConfiguration();
  const timeout = AbortSignal.timeout(INTELLIGENCE.timeoutMs);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let response;
  try {
    response = await (client || clientFor(config)).models.generateContent({
      model: config.model,
      contents: JSON.stringify({
        question,
        entities: references.map(({ token, kind }) => ({ token, kind })),
        today,
        timeZone,
      }),
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseJsonSchema: queryJsonSchema,
        maxOutputTokens: INTELLIGENCE.maxOutputTokens,
        automaticContinuation: false,
        abortSignal: combined,
        httpOptions: {
          timeout: INTELLIGENCE.timeoutMs,
          retryOptions: { attempts: 1 },
        },
      },
    });
  } catch (error) {
    if (combined.aborted)
      throw new AppError(
        signal?.aborted ? 499 : 504,
        signal?.aborted ? "AI_CANCELLED" : "AI_TIMEOUT",
        signal?.aborted
          ? "Request cancelled."
          : "The Intelligence request timed out. Please try again.",
      );
    throw providerError(error);
  }
  assert(
    response.text && response.text.length <= 16000,
    502,
    "AI_RESPONSE_INVALID",
    "Gemini could not produce a supported query. Please rephrase your question.",
  );
  let value;
  try {
    value = JSON.parse(response.text);
  } catch {
    throw new AppError(
      502,
      "AI_RESPONSE_INVALID",
      "Gemini returned an invalid query. Please rephrase your question.",
    );
  }
  const parsed = querySchema.safeParse(value);
  assert(
    parsed.success,
    502,
    "AI_RESPONSE_INVALID",
    "Gemini returned an unsupported query. Please rephrase your question.",
  );
  return parsed.data;
}
