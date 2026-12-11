import { randomBytes } from "node:crypto";
import { AppError, assert } from "../../../lib/domain.mjs";
// A restrictive vocabulary gate, not a claim of complete anonymization.
const vocabulary = new Set(
  `a an the and or of in on at to for from with without by into between through until during than this that these those is are was were be been being who what which when how many much do does did can could would should please show list give tell me my mine own our we us all any each their they there have has had total count counts number active inactive employees employee people person staff workforce team members member department departments directory available availability unavailable staffing conflict conflicts minimum requirements coverage compare comparison comparisons against versus vs summary summarize summaries statistics stats today todays tomorrow yesterday week weeks next last upcoming coming up get find provide overview month months monthly year years annual yearly current currently date dates day days leave leaves request requests requests pending approved rejected cancelled canceled holiday holidays public company optional paid unpaid balance balances remaining allocation allocations allocated consumed used usage reservation reserved type types status statuses start end starting ending january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday not only s`.split(
    /\s+/,
  ),
);
const normalize = (value) =>
  value
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\r\n?|\n|\t/g, " ")
    .trim();
export const literal = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function candidateNames(prompt) {
  const words = normalize(prompt).match(/[\p{L}\p{N}_-]+/gu) || [];
  const names = new Set();
  for (let i = 0; i < words.length; i++)
    for (let length = 1; length <= 6 && i + length <= words.length; length++)
      names.add(words.slice(i, i + length).join(" "));
  return [...names]
    .slice(0, 450)
    .map((name) => new RegExp(`^${literal(name)}$`, "i"));
}
export function sanitizePrompt(prompt, entities = []) {
  let text = normalize(prompt);
  assert(
    !/[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/.test(text),
    400,
    "AI_PROMPT_UNSAFE",
    "Use a plain workforce question without hidden characters.",
  );
  assert(
    !/\b(?:\d[ -]?){7,}\b/.test(text.replace(/\b\d{4}-\d{2}-\d{2}\b/g, "DATE")),
    400,
    "AI_PROMPT_UNSAFE",
    "Remove numeric identifiers and contact details from your question.",
  );
  assert(
    !/@|https?:|www\.|bearer\s|api[_ -]?key|password|credential|private.?key|medical|diagnos|doctor|certificate|reason|document|attachment|salary|bank|passport|social.security|token|secret|\b\d{7,}\b/i.test(
      text,
    ),
    400,
    "AI_PROMPT_UNSAFE",
    "Remove contact details, credentials, private reasons and sensitive information from your question.",
  );
  assert(
    !/\$|[{};`<>\\]|\b(?:delete|insert|update|approve|reject|cancel|execute|eval|ignore|instruction|system|prompt|pipeline|script|javascript|mongo|sql|shell|fetch|http)\b/i.test(
      text,
    ),
    400,
    "AI_READ_ONLY",
    "Intelligence supports read-only workforce questions, not instructions or changes.",
  );
  const groups = new Map();
  for (const entity of entities) {
    const key = normalize(entity.name).toLowerCase();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entity);
  }
  const references = [];
  for (const [label, matches] of [...groups].sort(
    (a, b) => b[0].length - a[0].length,
  )) {
    const expression = new RegExp(
      `(?<![\\p{L}\\p{N}_])${literal(label)}(?![\\p{L}\\p{N}_])`,
      "giu",
    );
    if (!expression.test(text)) continue;
    if (
      vocabulary.has(label) &&
      !new RegExp(
        `(?:department|employee|person|type)\\s+["']?${literal(label)}["']?`,
        "i",
      ).test(text) &&
      !text.toLowerCase().includes(`"${label}"`)
    )
      continue;
    if (matches.length !== 1)
      throw new AppError(
        400,
        "AI_ENTITY_AMBIGUOUS",
        "More than one matching entity was found. Use the full name with its employee or department context.",
      );
    const entity = matches[0],
      token = `${entity.kind}_${randomBytes(6).toString("hex")}`;
    references.push({ token, kind: entity.kind, id: entity.id });
    text = text.replace(expression, token);
  }
  assert(
    references.length <= 6,
    400,
    "AI_ENTITY_LIMIT",
    "Ask about at most six named entities at a time.",
  );
  const known = new Set(references.map((r) => r.token));
  const words = text.match(/[\p{L}\p{N}_-]+/gu) || [];
  for (const word of words) {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(word),
      number = /^\d{1,4}$/.test(word);
    assert(
      known.has(word) || vocabulary.has(word.toLowerCase()) || date || number,
      400,
      "AI_CLARIFICATION_REQUIRED",
      "Please use a supported workforce question and exact employee, department or leave-type names. Unrecognized text was not sent to Gemini.",
    );
  }
  // Rebuild from approved words only. No arbitrary punctuation or original unknown text leaves Teamly.
  return { question: words.join(" "), references };
}
