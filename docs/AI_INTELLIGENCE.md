# Teamly Intelligence

Teamly Intelligence is an independent, read-only workforce assistant at `/intelligence`. It uses the official `@google/genai` SDK to translate supported natural-language questions into strict query plans. Teamly executes authorized queries and formats all results locally. Gemini never receives employee records or database results and cannot execute code or modify business data.

## Feature boundary and setup

The feature was developed from `origin/main` at `3ac679c` on `feature/teamly-intelligence`, in the isolated worktree `.tool-cache/intelligence-worktree`. The active checkout and development server remain separate. The follow-up navigation integration adds Teamly Intelligence to the Workspace sidebar and search for admin/manager through the centralized ai.query permission. Workspace layouts, dashboards, global CSS, existing shadcn components and unrelated services remain unchanged.

All feature code is in `src/features/intelligence`. Lightweight entry points are `src/app/(workspace)/intelligence/page.js` and `src/app/api/ai/query/route.js`. The base feature updates `package.json`, `package-lock.json` and `.env.example`; the sidebar follow-up also updates the shared role and navigation configuration to add `ai.query` and the `/intelligence` link. The new test scripts and this document are independent of existing verification scripts.

```sh
npm install
# Configure server-only values in the deployment's ignored .env.local:
GEMINI_API_KEY=<your server Gemini API key>
GEMINI_MODEL=gemini-2.5-flash
npm run dev
# Open Teamly Intelligence in the sidebar, or /intelligence directly.
```

The key must never use a NEXT_PUBLIC_ prefix. The SDK client initializes lazily only when a question is planned. A missing/invalid key produces a safe feature-specific 503 response and does not break other Teamly functionality. The isolated worktree does not copy production credentials automatically; configure its environment explicitly when using it outside the synthetic test runner. Do not commit local environment files.

### Current model verification

The default retains the requested `gemini-2.5-flash` setting. Google's current documentation marks that model deprecated and says API calls are automatically routed to `gemini-3.5-flash-lite`; this is provider behavior, not a hidden Teamly fallback. Review the replacement's availability, quotas and pricing for your project, and set GEMINI_MODEL explicitly when migrating. Teamly omits temperature/thinking-budget assumptions so it does not depend on obsolete sampling/thinking settings. The model name is validated and configurable.

Sources checked 11 December 2026: [Gemini 2.5 Flash status](https://aistudio.google.com/docs/models/gemini-2.5-flash), [structured outputs](https://aistudio.google.com/docs/structured-output), [SDK generation configuration](https://googleapis.github.io/js-genai/release_docs/interfaces/types.GenerateContentConfig.html), [SDK HTTP timeouts](https://googleapis.github.io/js-genai/release_docs/interfaces/types.HttpOptions.html). The installed official SDK is 3.9.0. Structured JSON MIME type and JSON schema are supplied; JSON parsing and Zod validation remain mandatory.

Use the synthetic-only live check:

```sh
npm run test:intelligence:live -- --env-file .env.local
```

That script checks model metadata and plans one synthetic employee-count question. It imports no database or employee services, prints no credentials/provider diagnostics and accepts an explicit environment file to avoid stale inherited environment settings. Live verification in this session reached Google but was rejected as an invalid API key, including a retry read directly from the saved environment file. Model metadata plus structured-output success therefore remain unverified with the supplied credentials; no successful live model call is claimed.

## Architecture

1. Existing Firebase token authentication verifies identity/revocation and loads the MongoDB organization actor.
2. Feature access permits only active admin/manager accounts with the centralized ai.query permission. Employees receive an access-denied page and API 403.
3. The service refreshes current membership, organization and role using currentActor and existing MongoDB records.
4. Persistent per-user/per-organization quota counters protect provider and database usage.
5. Local entity lookup projects only matching names/codes, bound to the actor's organization. Names become random per-question EMP/DEPT/TYPE reference tokens. Ambiguous names request clarification.
6. A restrictive vocabulary gate rejects unsupported words, contacts, credentials, private reasons, medical/document content, numeric identifiers, hidden controls and instruction/code patterns before external communication.
7. Gemini receives only the reconstructed supported question, temporary tokens and their kinds, date/timezone context, allowed operations and the query JSON schema. No raw IDs, entity labels, database rows, history or results are sent.
8. The JSON plan is checked against strict Zod schemas. Entity references must exist in the server's local map and are resolved again in the same organization.
9. Teamly executes only explicit read operations. Membership/role are refreshed after provider latency and before returning results.
10. Deterministic templates create titles, summaries, statistics, tables and availability results locally. No second model call summarizes retrieved data.

The orchestration service is independent of React and accepts injected planner/executor/clock/limiter dependencies for tests. There is no production mock-provider environment switch. The API uses the existing authenticate, body and errorResponse helpers and the existing success/error envelopes.

## Supported domains and semantics

| Domain | Supported operations | Scope and computation |
| --- | --- | --- |
| Employees | list, count, department summary | Organization directory permissions. Active/inactive, exact local employee/department references. Counts cover all matching records, not the returned page. |
| Leaves | list, count, status summary, employees on leave | Reuses leavePipeline. Review scope excludes self, peers and higher ranks. Explicit personal scope allows own requests. Current requester roles are joined before count/page. On-leave queries require APPROVED and intersect stored chargedDates; date overlap alone is insufficient. |
| Departments | list, workforce summary, comparisons | Organization-scoped department records and current employee counts, including active counts and minimum staffing. |
| Holidays | list, count | Reuses queryHolidays, including category, date, department, personal applicability and legacy-scope handling. Optional holidays remain informational. |
| Availability | list, summary, comparison, conflicts | Reuses getAvailability and its existing holiday/work-calendar/staffing logic. Results expose department counts, not private reasons or peer leave details. |
| Balances | list, leave-type summary | Current annual balance records. Managers can read own balances and employee allocations; peer/higher balances are excluded. Explicit targets use canManageBalance or ownership. Admin retains organization access. |

Remaining balance and allocated-minus-remaining are deterministic. Used or reserved days includes pending reservations and is labeled accordingly; it is not claimed to be completed historical consumption. Multiple-date availability sums are worker-days, not distinct people. Coverage is available worker-days / working worker-days; wholly non-working periods have no numeric percentage. Staffing warnings remain advisory.

Relative dates resolve against the organization's timezone: today/tomorrow, Monday-based this/next week, this/last/next month, current/selected year, upcoming 30 days and explicit ISO date ranges. Custom ranges are limited to 366 days; availability/on-leave ranges are limited to 93 days. Current employee/department/balance records are not represented as historical employee snapshots. Unsupported combinations request clarification instead of silently inventing semantics.

The initial language surface is deliberately restrictive. Use exact full entity names and clear questions, such as:

- Who is on leave today?
- How many active employees do we have?
- Compare employee counts by department.
- Show pending leave requests.
- What holidays are coming up?
- Show next week's staffing conflicts.
- Summarize remaining leave balances.
- Show leave for Alex Example in Engineering (when those exact entities exist locally).

Each question is independent. No conversational follow-up inference, employee changes, approval decisions, leave reasons, medical records, documents, payroll, predictive leave advice, code execution or arbitrary queries are supported.

## REST contract

`POST /api/ai/query` requires the existing Firebase bearer token. No alternate authentication system or central dispatcher modification is introduced.

Initial request:

```json
{ "prompt": "Who is on leave today?" }
```

Pagination request:

```json
{ "continuation": "<server-signed continuation>", "page": 2 }
```

Exactly one of prompt or continuation is accepted. Prompt length is 3-600 characters. Unknown fields (including client roles, organizations, pipelines or plans) are rejected. Page starts at 1, maximum page 200; the planner's validated page size is 1-50 (default instructed to 20).

Successful responses are `{success:true,data:{type,title,summary,columns,rows,stats,pagination,context,notes}}`. Types are table, stats, availability or clarification. columns contains key/label pairs. rows contain only server-projected display fields. Statistics use the entire authorized matching set. Paginated results include currentPage, totalCount, totalPages, pageSize, maxPage and continuation. Clarification/stats have null pagination.

Errors preserve `{success:false,error:{code,message}}` and safe messages. Typical statuses: 400 unsupported/unsafe/invalid input, 401 missing/expired identity, 403 feature/scope/access change, 404 changed entity, 429 local/provider quota, 502 invalid provider JSON/plan, 503 missing/invalid configuration/provider/limiter availability, 504 timeout and 499 client cancellation. Successful responses are private/no-store and vary on Authorization; errors are no-store, also vary on Authorization. 429 adds Retry-After: 60. Next handles unsupported methods with 405.

Provider calls have a 20-second timeout and abort signal, one SDK retry attempt and a 2,048 output-token ceiling. Automatic continuation is disabled, preventing an unbounded sequence of generation calls. Client waits are bounded at 30 seconds and can be cancelled. Cancellation stops the client wait; Google documents that already-running service work may still incur usage.

Signed result continuations last ten minutes, bind UID/organization/role, contain validated plan/reference/date state and avoid replanning subsequent pages. The signature key is purpose-derived from the server Gemini key, so key rotation invalidates prior continuations. A process-random fallback is used only without configured key (primarily injected tests). Every page revalidates live membership, role, entity scope and business visibility. Pages query live data with stable sorting; this is not a frozen database snapshot. Continuations contain no raw question, credential or retrieved results.

## Data authorization and performance

Leave authorization reuses the existing database leavePipeline. Employee/balance/department queries use explicit MongoDB pipelines, mandatory organization filters and authorization before facet counts/limits. Selected entities are rechecked locally. None of the model's text becomes a field, operator, pipeline, executable string or database connection instruction. Responses project out emails, credentials, leave reasons, reviewer remarks, attachments and arbitrary record bodies.

Names are resolved using bounded exact-name candidates and up to 30 matches per entity kind, not an unbounded directory download. Paginated employee counts were tested against 5,007 records. Leave status/day summaries count all authorized matches. Department totals and balance allocations likewise precede pagination. All feature aggregate queries have a ten-second MongoDB maxTimeMS.

Availability deliberately retains the existing business service, including its current bounded employee/calendar/department compatibility lists. The feature caps computed date-by-department scope at 10,000 rows before invoking it. Availability results are filtered, summarized and paged locally after that bounded service calculation. Its statistics are never computed from just the displayed page. Scaling or replacing that existing algorithm remains a separate backend task.

## Quotas, privacy and persistence

The only new database collection is intelligenceRateLimits. It stores hashed counter identifiers, numeric counts and expiry timestamps; no prompt, response, token, entity name or API key. Atomic conditional upserts with unique IDs implement ten requests/minute per actor and sixty/minute per organization across processes. A TTL index on expiresAt removes expired windows. First use explicitly creates this feature-owned TTL index; grant normal createIndex/write permissions for this collection. Failure to initialize/enforce quota denies the feature safely rather than allowing unlimited usage. No business data migrations or model replacements are required.

The UI uses existing auth context, /me and TanStack Query to refresh access on focus and every minute. Chat is local React state, capped at ten exchanges and cleared on unmount or identity/organization/role remount. It is not stored in localStorage, server chat collections or a transcript service. Mutation garbage-collection time is zero and requests are not automatically retried. The page handles loading, provider/configuration error, empty, cancellation, clarification, table/stat/availability, pagination and access-denied states. All content is rendered as escaped React text; model-generated HTML/Markdown is never injected.

The vocabulary gate and local references reduce exposure but **do not guarantee complete anonymization**. Common words/numeric/date terms can still carry user meaning, and names can be ambiguous. Staff should not enter confidential details. Only supported question terms, reference kinds/tokens and date/timezone context cross the provider boundary. No employee record, retrieved result or prior chat turn is sent. No raw prompts/provider diagnostics are logged by the feature.

## Verification

```sh
npm test
npm run lint
npm run typecheck
npm run typecheck:design-system
npm run security:scan
npm run build
npm run test:database
npm run test:integration
npm run test:intelligence:database
npm run test:intelligence:integration
npm run test:intelligence:live -- --env-file .env.local
```

- Unit suite: 60 tests passed, including eleven new Intelligence tests covering access, strict schemas, safe vocabulary/entities, sensitive/injected inputs, dates, signed pages, orchestration privacy, HTTP envelopes and bounded SDK settings.
- Intelligence database suite: 8 tests passed (parent plus seven checks), using a disposable local MongoDB replica set. Covers hierarchy, charged-day filtering, projection/privacy, all domains, totals before paging, local entity resolution, authorization refresh after planning, cross-organization rejection, atomic persistent quotas and 5,007-employee pagination.
- Intelligence REST integration: six groups passed against the real Next.js production route, local Firebase Auth emulator and disposable MongoDB. The official SDK's network transport is intercepted by a test-only preload fixture with strict demo/localhost/fake-key guards. All six domains are exercised. This is not claimed as live Gemini model verification.
- Existing regression suites also passed: 19 database checks and 16 REST/Firebase emulator groups. The original checkout remained clean and its development server still returned HTTP 200 on port 3000.
- Production build passed, registering /intelligence and /api/ai/query. Lint, both existing type checks and the repository security scan passed.
- The isolated /intelligence route returned HTTP 200. Browser automation reported its access host unavailable; no authenticated visual, keyboard, mobile or dark-mode walkthrough is claimed.
- Live model verification remains blocked by Google's invalid-key rejection of the configured key. The test reports only a safe category and never prints keys or provider diagnostics. Configure a valid key, rerun the live command and then perform the manual UI walkthrough.

Initial validation caught and corrected a missing suggested-prompt vocabulary term and JSX text/formatting errors. Final command results, rather than planned tests, determine the verification status.

The integration runner overwrites all identity/database/provider targets with synthetic values, builds the app with demo public Firebase configuration and starts localhost:3102 and the Auth emulator at localhost:9099. It never reads .env.local or the configured Atlas target. It creates no production users. `-- --preview` keeps the disposable preview alive for UI checks; `.tool-cache/intelligence-stop` stops it and cleanup removes temporary credentials. Production code does not import or activate the synthetic provider fixture.

## Manual acceptance and rollout

1. Supply a valid Gemini key/model, verify the synthetic live check, restart the chosen development/deployment instance and open /intelligence directly.
2. Sign in as employee: confirm access denied and API 403. Sign in as manager/admin: confirm the assistant page and existing workspace theme. The sidebar item should appear only for admin/manager and open /intelligence.
3. Ask each suggested question, plus one exact named employee/department question, and compare results with authorized Teamly screens. Check manager own/peer/higher leave and peer/higher balance restrictions with direct API requests too.
4. Try unknown/ambiguous names, sensitive/contact/credential text, injection attempts, unsupported requests and invalid date periods. Confirm a safe clarification/error and no inappropriate action.
5. Exercise empty results, quota/provider timeout/missing key, cancel, retry, clear chat and pagination. Refresh or leave the page: transcript should clear. Change role/membership during a provider wait: results must be denied.
6. Inspect narrow/mobile and dark/light layouts, keyboard focus, screen-reader labels, result tables, staffing cards and error/live regions when a browser host is available.
7. Existing pages, workspace layout and dashboards are unchanged; the sidebar gains only the permission-filtered Intelligence item. No production deployment, branch merge or new sidebar integration is part of this task. Run normal project checks before merging and configure the feature-owned quota collection's permissions/index if your deployment restricts them.
