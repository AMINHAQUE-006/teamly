# Phase 2 implementation report

Date: 11 December 2026

## 1. Executive summary

Implemented the workforce enhancement in the existing Next.js App Router application, retaining MongoDB/Mongoose, Firebase Authentication, REST, TanStack Query, Tailwind, Zod and customized shadcn components. The application now supports administrator-assigned initial passwords, Firebase self-service password changes, three centralized roles, strict hierarchical leave reviews, scoped holiday management, holiday-aware transactional charge snapshots and database-paginated review queues. Existing identities, primary administrator protections, balances, decisions and charge history are preserved.

## 2. Original repository problems

Employee creation omitted initial credentials and directed employees through password recovery. Profile lacked a reauthenticated change-password flow. Authorization used scattered two-role admin checks. Personal and review leave views shared an oversized review-flag component. The holiday model existed without complete REST/UI management or charge integration. Historical leave listings loaded entire bounded collections before in-memory filtering/paging. Managers had no supported operational role, scope-aware queue or notifications.

## 3. Implemented behavior

- Exactly admin (Super Admin), manager (HR / Manager), employee (Employee), with explicit shared permissions and rank restrictions.
- Creation-only initial/confirm password fields, shared policy indicators and visibility toggles; direct credential submission outside TanStack caches.
- Profile personal information and Account & Security; exactly three password fields; Firebase credential reauthentication followed by updatePassword.
- Operational manager department/type/employee-allocation/holiday management; directory remains read-only and privileged users/settings/audit logs are restricted.
- Separate My Leave / Leave Requests pages, shared forms/preview/table/filters/details/review dialogs, server-derived actions, cancellation confirmations and mutation refreshes.
- Scoped holiday CRUD with soft deactivation, filters, upcoming summaries, details, audit events and impact warnings; holidays appear in dashboards, team/personal calendars and the leave date picker.
- Snapshot-aware holiday charging, work-calendar weekdays, optional-holiday policy and staffing awareness.
- Strict higher-rank approvals; author-only cancellation; role/status revalidation within transactions; reviewer role/time/history and legacy decision compatibility.
- Authorized organization/role/name/department/type/date/status queries and stable pagination/counts inside MongoDB.
- Isolated test coverage, additive CI checks, updated documentation and an explicit dry-run holiday/index migration.

## 4. Files created and modified

The following manifest covers the full enhancement:

- `.github/workflows/pr-ci.yml`
- `README.md`
- `docs/API.md`
- `docs/ARCHITECTURE.md`
- `docs/HOLIDAY_MANAGEMENT.md`
- `docs/LEAVE_APPROVAL_WORKFLOW.md`
- `docs/MIGRATION.md`
- `docs/PHASE_2_IMPLEMENTATION_REPORT.md`
- `docs/RBAC.md`
- `docs/SETUP.md`
- `package.json`
- `scripts/integration.mjs`
- `scripts/migrate-holidays.mjs`
- `scripts/seed-demo.mjs`
- `src/app/(workspace)/holidays/page.js`
- `src/app/(workspace)/leave/page.js`
- `src/app/(workspace)/requests/page.js`
- `src/app/api/v1/[...path]/route.js`
- `src/components/teamly/AccountSecurity.jsx`
- `src/components/teamly/Balances.js`
- `src/components/teamly/Calendar.js`
- `src/components/teamly/Dashboard.js`
- `src/components/teamly/Departments.js`
- `src/components/teamly/Employees.js`
- `src/components/teamly/Holidays.jsx`
- `src/components/teamly/Leave.js`
- `src/components/teamly/PasswordFields.jsx`
- `src/components/teamly/Profile.js`
- `src/components/teamly/Settings.js`
- `src/components/teamly/Shell.js`
- `src/components/teamly/leave/LeaveApplicationForm.jsx`
- `src/components/teamly/leave/LeaveImpactPreview.jsx`
- `src/components/teamly/leave/LeaveRequestDetails.jsx`
- `src/components/teamly/leave/LeaveRequestFilters.jsx`
- `src/components/teamly/leave/LeaveRequestsPage.jsx`
- `src/components/teamly/leave/LeaveRequestsTable.jsx`
- `src/components/teamly/leave/LeaveReviewDialog.jsx`
- `src/components/teamly/leave/MyLeavePage.jsx`
- `src/components/teamly/shared.js`
- `src/components/ui/calendar.jsx`
- `src/contexts/authContext.js`
- `src/lib/api/dispatch.js`
- `src/lib/api/server.js`
- `src/lib/change-password.mjs`
- `src/lib/domain.mjs`
- `src/lib/holiday-rules.mjs`
- `src/lib/password-policy.mjs`
- `src/lib/rbac.mjs`
- `src/lib/storage/validation.mjs`
- `src/lib/validation/schemas.js`
- `src/migrations/holidays.mjs`
- `src/models/calendar.mjs`
- `src/models/identity.mjs`
- `src/models/leave.mjs`
- `src/repositories/database.mjs`
- `src/repositories/leave-queries.mjs`
- `src/services/authorization.mjs`
- `src/services/availability.service.js`
- `src/services/employee.service.js`
- `src/services/holiday.service.js`
- `src/services/leave.service.js`
- `src/services/storage.core.mjs`
- `tests/database.integration.mjs`
- `tests/domain.test.mjs`
- `tests/rbac-holidays.test.mjs`
- `tests/validation.test.mjs`

## 5. Database models and indexes

The existing employee model adds manager, employeeIdentifier, workCalendarId and non-credential provisioning state. Short-lived provisioning attempt/lease metadata prevents concurrent publication of the same deterministic identity; failed attempts release their own lease or expire safely. The existing holiday model adds description/category/scope/departmentIds/scopeKey/creator/updater fields, a partial unique organization/date/scopeKey index and date/scope indexes. No duplicate model/collection is introduced.

Leave requests add applicableHolidays, reviewerRole, decisionAt and append-only decision history while retaining legacy approved/rejected/processed fields. Additional organization/status/createdAt/ID and department/date indexes match the review query patterns. All existing schema validations, reservation invariants, private GridFS metadata and audit protections remain in force. Existing roles are not rewritten.

## 6. REST endpoints

Employee POST now requires initial password and matching confirmation. Privileged PATCH bodies reject credentials. Existing employee/department/type/balance/review/file endpoints enforce the permission hierarchy. GET leave/requests now executes the scoped aggregation and adds summary/onLeaveToday/action metadata without removing its pagination envelope.

Added POST /leave/preview; GET/POST /holidays; GET/PATCH/DELETE /holidays/:id; GET /work-calendars; GET /audit-logs. Holiday PATCH accepts true partial fields without injecting creation defaults. Holiday POST returns 201. DELETE softly deactivates. Details include current requester/department/designation/balance and decision history. Attachment list/read/write authorization respects the associated request and current hierarchy. There is no REST self-service password update endpoint. See [API.md](API.md).

## 7. Role and permission matrix

| Operation | Super Admin | HR / Manager | Employee |
| --- | --- | --- | --- |
| Accounts and role assignment | Yes; primary/self protections retained | No | No |
| Employee directory | Yes | Read-only | No |
| Departments and leave types | Manage | Manage | Lookup |
| Leave applications/history/profile/password | Own | Own | Own |
| Review employee leave | Yes | Yes | No |
| Review manager leave | Yes | No | No |
| Review Super Admin / self leave | No | No | No |
| Allocation changes | Yes | Employees only; never own/peer/higher | No |
| Holiday management | Yes | Yes | Applicable read-only |
| Availability | Organization | Organization | Own department |
| Security settings and audit | Yes | No | No |

Full permission identifiers and helpers are documented in [RBAC.md](RBAC.md).

## 8. Authentication workflow

Creation validates the centralized policy before Firebase. It uses the existing deterministic organization/email UID, creates a disabled Firebase user with the assigned password, transactionally saves credential-free MongoDB employee/membership records, sets organization identity claims, then publishes the saved account status. Existing accounts conflict; recoverable pending accounts retain the original credential. Failed pre-Mongo creation leaves a disabled identity; failed publication releases its own five-minute lease when possible. In-flight identities conflict rather than accepting a second password. Legacy unmarked disabled identities have a one-minute recovery cooldown. Retry with the originally assigned password; recovery never overwrites an established credential.

The security dialog validates policy/matching/different-current-password, obtains the current Firebase user, checks password-provider support, constructs an email credential, reauthenticates and updates the password. Current credentials never pass through Teamly APIs. Fields clear after completion/dismissal, errors are mapped to clear messages and token refresh for the same identity preserves the mounted dialog. Forgot Password remains available. MongoDB/audit/REST responses contain no password fields.

## 9. Leave approval workflow

Only a distinct active same-organization reviewer with leave.review and strictly higher current role rank can approve or reject PENDING leave. The service rereads actor and owner in the transaction and writes revisions to conflict with role changes. Employee requests need one manager OR administrator decision; manager requests need an administrator. Super Admin requests show the no-reviewer limitation and cannot self-approve.

Paid balances reserve on submission, approval does not deduct again, rejection/cancellation refund once, duplicate decisions conflict, and adjustments retain reservation coverage. Cancellation is author-only under the existing start-date/status rules. Decisions retain identity/role/time/remarks and history. Submission notifications target current eligible reviewers; decisions and cancellations notify appropriate participants without confidential reasons. See [LEAVE_APPROVAL_WORKFLOW.md](LEAVE_APPROVAL_WORKFLOW.md).

## 10. Holiday calculations

Resolve the active employee's department/calendar, load active date-range holidays, exclude non-working weekdays and applicable public/company holiday dates once, reject zero-charge requests, validate paid balance, persist charge/holiday snapshots and reserve the resulting whole days transactionally. Optional holidays are informational. Organization revision writes coordinate holiday/weekday changes with new submissions. Server previews expose calendar/non-working/holiday/charge/balance information and never replace final recalculation.

Holiday changes return a conservative date-overlap impact warning; no submitted snapshot or balance is silently rewritten. Availability distinguishes non-working staff/days and never flags a fully closed department as an ordinary shortage. Staffing warnings remain advisory. See [HOLIDAY_MANAGEMENT.md](HOLIDAY_MANAGEMENT.md).

## 11. Database query optimization

The leave repository matches organization, joins current organization-scoped employee records, excludes unauthorized roles/self and applies filters before count/page operations. A facet returns limited stable-sorted items, total count, authorized status counts and today's approved employees. Literal search escapes regex syntax. Individual-ID APIs repeat the same scope requirements; clients cannot forge requester/reviewer roles. Range projections replace full-history leave reads in availability, overlap checks are range-bounded and balance adjustments query the target employee's reserved requests. The integration fixture verifies 5,012 records with 5,010 manager-visible records, disjoint pages and role/organization/name/date/type filters.

## 12. Security improvements

Credentials remain Firebase-only; no shared default, browser storage persistence, query/mutation caching or credential logging was introduced. MongoDB roles/status and memberships remain authoritative. Permission navigation is generated from the shared configuration, workspace routes have independent guards and REST/services enforce access. Current-role decision revalidation, target/reviewer revision writes, primary-owner protection, scope checks, strict schemas and GridFS request ownership prevent privilege escalation and direct-ID bypasses. Audit entries contain changed field names rather than secrets or copied leave reasons. No infrastructure or runtime stack replacement was introduced.

## 13. Migration and rollout

Existing admin/employee users keep their roles and credentials. No leave/balance/UID/ownership migration is needed. Existing holiday records retain legacy applicability and category behavior. Run `npm run migrate:holidays` first for a read-only plan. Under an operator-controlled write pause, `npm run migrate:holidays -- --apply` backfills only holiday metadata, audits changes, creates the new indexes and removes only the exact obsolete unique organization/date/calendar index. Reruns are idempotent; conflicts abort apply. New installations create the new indexes directly. Production migration, seeding and deployment were not performed. See [MIGRATION.md](MIGRATION.md) and [SETUP.md](SETUP.md).

## 14. Verification results

| Command | Result |
| --- | --- |
| npm ci | Passed; 696 packages installed, audit reported 0 vulnerabilities |
| npm run lint | Passed |
| npm test | Passed: 49 tests, zero failures/skips |
| npm run typecheck | Passed |
| npm run typecheck:design-system | Passed |
| npm run test:database | Passed: 19 tests including the parent suite, zero failures/skips |
| npm run security:scan | Passed |
| npm run build | Passed; workspace/API routes including /holidays generated |
| npm run test:integration | Passed: 16 REST/emulator verification groups; includes a production build |

Database tests start a disposable MongoDB replica set. REST tests start another disposable set and the demo-teamly local Firebase Auth emulator. They do not use the configured production database. Tests cover forged claims/roles, account creation/password login and changes, self/peer/higher-rank review denials, operational restrictions, private attachments, cross-organization access, concurrent submissions/decisions/refunds, immutable holiday snapshots, >5,000-record queries and migration dry-run/apply/index safety.

Transient verification issues resolved: the first npm ci hit a Windows native CSS file lock, so the existing development server was stopped and installation rerun successfully. Type checking caught a missing storage authorization import, which was fixed. The first expanded emulator run caught holiday POST returning 200 instead of 201; the route creation list was corrected and the complete suite rerun successfully. A direct schema probe caught Zod defaults leaking into partial holiday updates; an explicit no-default patch schema plus a regression assertion corrected it. No test is reported passed solely because it was planned.

## 15. Known limitations and remaining operational work

- Production data migration/deployment and an authenticated browser walkthrough remain operator verification steps; no visual/browser interaction test was executed in this session. Compile, schema, database, REST and real Firebase client/emulator workflows were executed.
- The deliberate strict hierarchy leaves Super Admin leave without an eligible reviewer. No peer/self override or sequential approval stage exists.
- Optional holiday entitlements, half days, automatic historical reconciliation and a dedicated work-calendar CRUD screen are outside this phase. Configured work calendars can be assigned/used; organization weekdays remain the fallback.
- Holiday impact counts are conservative date-overlap warnings and can include unaffected scopes. They never trigger hidden charge adjustments.
- Non-leave compatibility lists (employees, departments, files, notifications and balance lists) retain their existing bounded repository guard/in-memory behavior. Leave history, review counts/pages and availability history no longer depend on the 5,000-record full-history read.
- There is no broader equal-rank administrator history view. Requester roles used for eligibility are current records; legacy reviewer metadata remains readable when new fields are absent.
- Incomplete account publication is recoverable with the original initial credential; ambiguous failures can require waiting for the provisioning lease to expire. Passwords are never stored to facilitate recovery.

## 16. Manual verification

1. Rehearse the migration dry-run/apply on a database copy; inspect scope conflicts and indexes. Check a second apply reports no updates and existing leave snapshots/balances/UIDs are unchanged.
2. As Super Admin, create employee and manager accounts with distinct compliant passwords. Check policy/mismatch errors and that edit dialogs show no password fields. Sign in immediately with each assigned credential.
3. As each role, open My Profile > Account & Security. Try incorrect current password, mismatch, same new/current and unsupported provider; then change successfully. Sign out and verify old password fails/new password succeeds. Cancel/reopen and confirm cleared fields.
4. Verify each sidebar/route. Managers see a read-only employee directory and operational departments/types/employee allocations/holidays. Direct settings/audit/account/role and own/peer/higher allocation operations must return 403.
5. Submit employee leave and review once as manager; submit another and review as Super Admin. Submit manager leave and verify only Super Admin can review. Attempt self/peer/higher/processed-ID decisions and confirm refusal. Verify Super Admin no-reviewer message.
6. Add organization, department and calendar holidays, plus optional/weekend holidays. Preview a Monday-Friday range with a Wednesday company holiday: four charged days. Verify zero-working-day ranges fail and optional holidays remain chargeable.
7. Edit/deactivate a holiday overlapping leave: inspect the impact warning and unchanged charge snapshot/reservation. Verify working/non-working days, named holiday markers, personal/team calendars and upcoming summaries.
8. Exercise request tabs, combined filters, debounced employee search, sorting, next/previous pages, details, private attachments and availability confirmations. Check notifications/counts/balances refresh while filters remain selected.
9. Use two simultaneous reviewers and duplicate cancel requests; verify one decision/refund, no balance inflation and correct decision history/audit field names. Test another organization's IDs and unauthorized attachment IDs.
