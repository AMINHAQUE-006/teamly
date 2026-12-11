# Teamly MongoDB foundation

## Request flow

Browser UI / TanStack Query -> REST /api/v1 -> Firebase token verification -> MongoDB membership + employee authorization -> application services -> organization-scoped repositories -> Mongoose / MongoDB Atlas.

Firebase owns credentials, ID tokens, account disablement and password reset. MongoDB owns organizations, identity UID mappings, memberships, employees, departments, leave types, requests, balances, holidays, work calendars, notifications, file metadata, cleanup jobs and audit logs. No business queries go to Firestore. No GraphQL, AWS, NestJS or separate backend deployment is introduced.

## Code boundaries

| Layer | Location | Responsibility |
| --- | --- | --- |
| REST | src/app/api, src/lib/api | Existing route contracts, validation and error envelopes |
| Services | src/services | Leave lifecycle, employees, identity authorization, setup, availability, files |
| Repositories | src/repositories/database.mjs | Mandatory organization filters, validated writes, units of work, audit appends |
| Models | src/models | Fourteen typed Mongoose schemas and indexes |
| Database | src/lib/db | Server-only lazy connection, configuration, shared pool |
| Files | src/lib/storage, src/services/storage.core.mjs | Private GridFS streams and recoverable cleanup |
| Migration | scripts/migrate-firestore.mjs, src/migrations | Explicit read-only Firestore source and conditional MongoDB inserts |

The repository exposes a small document interface (`collection/doc/get` and unit-of-work operations) to preserve the existing services and API serialization. This interface is implemented entirely with Mongoose. It is not a Firestore client or a dual-write adapter. New application queries should stay behind repositories.

## Connection and indexing

One process-wide cached connection promise survives Next.js development reloads and is shared with GridFS. Pool maximum is 20, idle timeout 60 seconds, and server selection/connect timeout 10 seconds. Failed initial connections clear the cache so later calls can retry. Changing the URI/database requires a process restart. Modules are guarded by `server-only`; plain Node scripts use `--conditions=react-server`. Builds do not contact configured databases.

Automatic runtime index creation is disabled. `setup:admin` creates missing indexes, and existing installations can run `db:indexes`. Neither command calls `syncIndexes`, drops collections or removes indexes. Index creation can fail on duplicate existing data and must be resolved before accepting traffic.

## Identity and organization isolation

Organization IDs and externally visible record IDs remain strings. Scoped MongoDB `_id` values are `organizationId:recordId`, with an additional unique `(organizationId, recordId)` index. Every scoped read, replacement and deletion includes the organization ID. Responses keep the previous logical `id` and `_id` values; internal composite IDs do not leak into REST contracts.

Global `users` hold Firebase UID mappings. `memberships` hold organization pointers and have a globally unique Firebase UID for the current one-organization-per-user contract. Legacy `db.collection("users")` service calls resolve to memberships and transactionally initialize the separate user mapping. Multi-organization switching is deferred.

Roles and active status are read from MongoDB employees on each authenticated request. Token claims do not select the organization or authorize an administrator. Firebase UID remains the employee identifier. The primary administrator cannot be replaced through the repository or deactivated/demoted through employee administration. Account creation/claims and MongoDB cannot share a distributed transaction; deterministic employee UIDs, disabled pending employee accounts and repeatable setup allow recovery.

## Collections and indexes

All scoped collections have a unique organization/record index. Additional indexes include organization/UID and organization/email for employees; organization/employee/year for balances; organization/code for leave types; organization/employee/status/date-range and organization/status/createdAt for requests; organization/recipient/createdAt for notifications; organization/owner/state and organization/GridFS ID for file metadata; organization/notBefore for cleanup; organization/date/scopeKey uniqueness, organization/active/date/department scope and organization/calendar/date for holidays; organization/createdAt for audit logs.

Schemas validate identifiers, roles, statuses, names, dates, time zones, working weekdays, integer quantities, distinct balance entries, nonnegative balances, allocation bounds, charge snapshots and reservation states. Unknown fields fail validation rather than being silently discarded during migration. Legacy `id` fields are explicitly preserved.

## Transactions and concurrency

Units of work use snapshot reads, majority writes and the primary read preference. Operations within a session run serially, including reads requested concurrently by existing services. Writes are buffered, validated as complete documents and flushed within the same transaction. The driver retries transient conflicts; concurrent first-creation duplicate-key conflicts receive bounded retries. Standalone MongoDB fails with `TRANSACTIONS_REQUIRED`.

Paid submission atomically checks overlaps, reserves balance, snapshots charged dates, creates the request and notification, and increments the employee revision. Unpaid submission also increments the employee revision to prevent two overlapping requests passing a snapshot check concurrently. Decisions atomically update status, refund only reserved days, update employee revision and create notifications. Balance initialization never resets consumed days, and allocation adjustments must cover pending and approved reservations.

Repository mutations append an audit event in the same transaction. Audit events record actor, resource, action and changed field names, avoiding copies of private reasons or credentials. The repository does not expose mutation of audit events.

## File lifecycle

GridFS and metadata use the same MongoDB database and pool. Upload bytes are streamed outside multi-document transactions, since GridFS is not transactional. Metadata, parent links and durable cleanup markers are transactional. File states, revision checks, ownership metadata and delayed cleanup prevent deleting published bytes after an ambiguous response or replacing a newer file version. File URLs and authorization behavior are retained. Existing legacy provider records remain metadata-only until reuploaded through the supported replacement flow.

## Compatibility and current limits

REST paths, envelopes, pagination shape, Firebase login/reset, UI and TanStack Query are preserved. Leave lists use an organization-scoped MongoDB aggregation with a current-employee lookup, permission scope, filters and a facet for paginated records/counts/status summaries. Availability queries project only overlapping pending/approved leave within the requested range. These paths no longer load the full historical leave collection or use its 5,000-record guard. The compatibility repository retains the guard for other lists such as departments, employees and files; those remain bounded and should receive dedicated pagination as those collections grow. Migration planning holds the selected organization's records in memory while source reads are paged. Audit retention and cleanup scheduling remain operator decisions; there is no automatic deletion policy.

Transaction serialization follows the [Mongoose transaction guidance](https://mongoosejs.com/docs/transactions.html). Connection reuse follows the [Mongoose connection API](https://mongoosejs.com/docs/connections.html).

## Role hierarchy and credential boundaries

`src/lib/rbac.mjs` owns the exact role catalog, explicit permissions, navigation configuration, rank comparison and reusable authorization helpers. Shell route checks and permission components improve UX; every REST boundary enforces permissions independently. Services re-read active MongoDB actors and target employee records during sensitive transactions. Reviewer/target revisions are written to conflict with concurrent role changes; role claims never authorize a decision. The organization revision serializes holiday/working-day changes with leave submissions.

Initial credential requests use a direct REST call outside TanStack mutations so passwords do not enter mutation/query caches. The creation schema strips credential fields before repository writes. Firebase users start disabled, MongoDB identity/membership records commit transactionally, then claims and enabled state are published. Failed precommit provisioning leaves a disabled deterministic identity for recovery. Existing credentials are never overwritten on retry. `provisioningPending` records incomplete publication, and attempt identifiers with five-minute leases serialize recovery; finalized accounts reject duplicate creation. The profile security dialog keeps credentials in component state, validates the shared policy and uses Firebase client reauthentication before updatePassword. Identity-preserving token refreshes retain the mounted profile rather than clearing the form mid-workflow.

## Holidays and leave snapshots

The existing holiday model is extended, not duplicated. Applicability is organization, selected departments, or one work calendar; legacy calendarId-only holidays retain their scope. The employee calendar supplies weekdays when configured and active, otherwise organization settings apply. Active public/company holidays remove working dates; optional holidays remain informational. Submissions store chargedDates and applicableHolidays inside the reservation transaction. Holiday changes never rewrite prior requests or balances, and return a conservative date-overlap impact count.

MyLeavePage and LeaveRequestsPage compose shared tables, filters, details, calculation previews and review dialogs. Only the server returns action eligibility. Review decisions append history while preserving approvedBy/approvedOn/rejectedBy/rejectedOn/processedBy compatibility. One eligible decision completes review. Reviewer notifications are individually addressed according to the same hierarchy. See [RBAC](RBAC.md), [holiday policy](HOLIDAY_MANAGEMENT.md) and [workflow](LEAVE_APPROVAL_WORKFLOW.md).
