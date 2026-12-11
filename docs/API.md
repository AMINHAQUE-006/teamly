# REST API v1

Base: `/api/v1/`. Every endpoint requires `Authorization: Bearer <Firebase ID token>`
unless explicitly marked public. Identity is verified server-side, including
revocation, live active membership, organization and resource ownership. Roles come from the trusted employee record, never request fields or arbitrary claims. `admin` means Super Admin; `manager` means HR / Manager. See [RBAC.md](RBAC.md).

Success: `{"success":true,"data":...}`. Error:
`{"success":false,"error":{"code":"VALIDATION_ERROR","message":"..."}}`.
Creation returns 201; reads/updates and idempotent balance initialization return 200. Errors include 400 validation,
401 session, 403 permission, 404 missing resource/route, 409 conflict, 413 upload
limit, 503 file-storage unavailability and sanitized 500 internal failures. Unknown route/method combinations return 404; unsupported HTTP verbs are rejected by Next.js with 405.
No tokens, private keys or stack traces are returned.

## Routes

| Method | Route                         | Access / body                                                           |
| ------ | ----------------------------- | ----------------------------------------------------------------------- |
| GET    | `/api/health`                 | Public liveness only; no database call                                  |
| GET    | `/me`                         | Own employee profile + organizationId                                   |
| PATCH  | `/me`                         | Own name and/or designation only                                        |
| GET    | `/employees`                  | Super Admin / Manager directory; search, departmentId, active, page, limit                        |
| POST   | `/employees`                  | Super Admin; name, email, password, confirmPassword, departmentId, role, active, designation, employeeIdentifier, workCalendarId  |
| GET    | `/employees/:id`              | Super Admin full details / Manager directory fields                                                          |
| PATCH  | `/employees/:id`              | Super Admin; name, designation, employeeIdentifier, workCalendarId, departmentId, role, active; email immutable   |
| DELETE | `/employees/:id`              | Admin; deactivates, disables Auth and revokes sessions                  |
| GET    | `/departments`                | Members; list including archived                                        |
| POST   | `/departments`                | Super Admin / Manager; name, minimumStaffing (default 0), active                        |
| GET    | `/departments/:id`            | Members; department details                                             |
| PATCH  | `/departments/:id`            | Super Admin / Manager; name, minimumStaffing, active                                    |
| DELETE | `/departments/:id`            | Super Admin / Manager; archives only without active employees                           |
| GET    | `/leave/requests`             | Authorized review queue; mine=true for personal requests; filters below                                  |
| POST   | `/leave/requests`             | Members; leaveTypeCode, leaveStartDate, leaveEndDate, reason            |
| GET    | `/leave/requests/:id`         | Own or current higher-rank reviewer; private reason/details and server actions                                    |
| PATCH  | `/leave/requests/:id`         | Author; pending reason only (10-1000 characters)                        |
| POST   | `/leave/requests/:id/approve` | Eligible higher-rank reviewer, excluding self; `{remarks}` optional                             |
| POST   | `/leave/requests/:id/reject`  | Eligible higher-rank reviewer, excluding self; nonempty `{remarks}` required                    |
| POST   | `/leave/requests/:id/cancel`  | Author only; pending or not-yet-started approved request               |
| GET    | `/leave/balances`             | Own; Super Admin optional employeeId; Manager employee allocations and own read-only; year defaults current UTC year  |
| POST   | `/leave/balances`             | Super Admin / eligible Manager; `{employeeId,year}` idempotently initializes missing allocations |
| PATCH  | `/leave/balances/:id`         | Super Admin / eligible Manager; `{leaves:[{leaveTypeCode,allocated,balance}]}`                   |
| GET    | `/leave/types`                | Members; types including archived                                       |
| POST   | `/leave/types`                | Super Admin / Manager; name, uppercase code, yearlyQuota, paid, active                  |
| PATCH  | `/leave/types/:code`          | Super Admin / Manager; name, yearlyQuota, active; code/paid immutable                   |
| DELETE | `/leave/types/:code`          | Super Admin / Manager; archives type                                                    |
| GET    | `/availability`               | Members; from, to, departmentId; eligible reviewer requestId for proposed request   |
| GET    | `/availability/conflicts`     | Same filters; only below-minimum rows                                   |
| GET    | `/dashboard`                  | Role-specific counts, upcoming leaves and availability                  |
| GET    | `/notifications`              | Own + admin audience; page, limit                                       |
| PATCH  | `/notifications/:id`          | Authorized recipient; `{read:true}`                                     |
| GET    | `/settings`                   | Members; name, timeZone, workingDays, logoFileId                        |
| PATCH  | `/settings`                   | Admin; `{name,timeZone,workingDays:[0,...,6]}` (0 Sunday)               |
| GET    | `/files`                      | Own metadata or authorized administrative metadata; requestId scopes attachments                           |
| POST   | `/files`                      | Multipart `file`, `purpose`, optional employeeId/requestId              |
| GET    | `/files/:id`                  | Authorized private bytes; `?metadata=true` returns JSON metadata        |
| PATCH  | `/files/:id`                  | Authorized owner/admin; multipart replacement with stable URL           |
| DELETE | `/files/:id`                  | Authorized owner/admin; branding deletion admin only                    |

Request listing filters: `mine=true`, `status` (PENDING, APPROVED, REJECTED, CANCELLED), `employeeId`, `departmentId`, `leaveTypeCode`, inclusive date overlap `from` / `to`, literal employee-name `search` (max 100 characters), `requesterRole` (Super Admin only), `sort` (createdAt, leaveStartDate, days, employeeName), `direction` (asc, desc), `page`, `limit`. Default sort: createdAt descending plus internal ID as a stable tie breaker. Authorization, current-role lookup and filters run inside MongoDB before count/pagination. The review scope excludes self, equal and higher roles. Employees cannot override personal scope.

Paginated responses contain `{items,totalCount,totalPages,currentPage}`. Leave lists also include `summary` (status counts in the authorized filtered scope, independent of the selected status tab) and `onLeaveToday`. Each leave row has server-derived `actions: {approve,reject,edit,cancel}`. Individual details add current role/department/designation, current balance and decision metadata/history. Actions are rechecked during mutation and cannot authorize a request by themselves. Page starts at 1, limit defaults to 20 and is capped at 100. Dates are YYYY-MM-DD; availability ranges are at most 93 days (366 for an eligible review preview).

Additional endpoints:

| Method | Route | Contract |
| --- | --- | --- |
| POST | `/leave/preview` | All roles; `{leaveTypeCode,leaveStartDate,leaveEndDate}`. Returns calendarDays, nonWorkingDates, applicableHolidays, chargedDates, days, paid, availableBalance, remainingBalance. No reservation. |
| GET | `/holidays` | Authenticated; own applicable scopes for Employee, all scopes for operational managers. `year`, `month` (requires year), `from`, `to`, `search`, `departmentId`, `category`, `active`, `mine=true` (personal applicability for any role), `page`, `limit`. Paginated envelope. |
| POST | `/holidays` | Super Admin / Manager; name, date, description, category (`public`, `company`, `optional`), scope (`organization`, `departments`, `calendar`), departmentIds, calendarId, active. Returns holiday and impact warning. |
| GET | `/holidays/:id` | Authenticated; same scope restrictions. |
| PATCH | `/holidays/:id` | Super Admin / Manager; partial holiday fields, validated after merge. |
| DELETE | `/holidays/:id` | Super Admin / Manager; soft deactivation, preserving history. |
| GET | `/work-calendars` | Authenticated; configured work calendars for assignments and holiday selection. |
| GET | `/audit-logs` | Super Admin only; database pagination (`page`, `limit`). Values and credentials are excluded from audit changes. |

Employee creation requires matching password / confirmPassword under the shared eight-character, uppercase, lowercase, digit and special-character policy. Credential fields are accepted only for creation and never returned or persisted. Existing-account conflicts return 409. Self-service password change is exclusively Firebase client reauthentication plus updatePassword; there is no Teamly REST password endpoint.

```js
// Native fetch example. Firebase refreshes expired ID tokens automatically.
const token = await auth.currentUser.getIdToken();
const response = await fetch("/api/v1/leave/requests", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    leaveTypeCode: "PL",
    leaveStartDate: "2027-03-08",
    leaveEndDate: "2027-03-10",
    reason: "Planned personal time away.",
  }),
});
const result = await response.json();
```

Amounts are whole days. Holidays are resolved server-side from the current employee department and work calendar. Optional holidays remain working days. No client-supplied employee, organization, payment policy,
status or deduction amount is accepted when submitting leave. `paid`, `days`,
`chargedDates`, `reserved` and `year` are derived server-side. Adjustments include
all initialized types and preserve enough used allocation for reservations.

File purposes: `profile`, `documents`, `attachments` (requestId required),
`medical` (requestId required), `branding` (admin). employeeId defaults to self and may target another employee
only for an administrator. Limits default to 2 MiB for profile/logo images and 5 MiB for documents/attachments/medical certificates. Validate extension, MIME and content for PNG/JPEG/WebP/PDF; profile
and branding require images. Private images use authenticated fetch + local blob
URLs in the UI. Metadata never supplies a public download URL.

## Legacy operation migration

| Previous operation                  | REST replacement                                     |
| ----------------------------------- | ---------------------------------------------------- |
| searchUser                          | GET employees?search= (admin)                        |
| getAllLeaveRequests                 | GET leave/requests                                   |
| getMyLeaveRequests                  | GET leave/requests?mine=true                         |
| getLeaveBalance                     | GET leave/balances?employeeId=&year=                 |
| getLeaveTypes                       | GET leave/types                                      |
| getAllEmployeesLeaveBalance         | GET employees + GET leave/balances?year=             |
| getLeaveBalanceStats                | GET dashboard + balances (no fixed SL/PL/LWP totals) |
| createLeave                         | POST leave/types                                     |
| applyLeave                          | POST leave/requests                                  |
| approveLeave                        | POST leave/requests/:id/approve                      |
| rejectLeave                         | POST leave/requests/:id/reject                       |
| cancelLeaveRequest                  | POST leave/requests/:id/cancel (history retained)    |
| updateEmployeeLeaveBalanceBulk      | PATCH leave/balances/:id                             |
| initializeLeaveBalance              | POST leave/balances                                  |
| v0 admin users CRUD                 | employees routes; DELETE deactivates                 |
| v1 leave initialization             | POST leave/balances                                  |
| v1 CSV import                       | Removed; explicit balance editor replaces it         |
| birthday reminders / FCM token APIs | Removed; transactional in-app notifications          |

The six retained leave data hook responsibilities live in
`src/hooks/rest/leave.js`: useAllEmployeesLeaveBalance, useLeaveBalance,
useLeaveRequests, useLeaveStatsQuery, useMyLeaveRequests, useUpdateLeaveBalance.
TanStack Query handles loading/error/cache states, request cancellation, polling
and mutation invalidation. New generic UI resources use the same REST client.
All old schemas/resolvers/scalars/providers/fetch wrappers and runtime packages
were removed; no compatibility endpoint executes GraphQL.


Phase 1 preserves the REST routes and JSON envelopes. Authentication now reads MongoDB memberships/employees after Firebase token verification. IDs remain original logical strings, not internal organization-prefixed storage IDs. MongoDB conflicts return HTTP 409; database unavailability returns a safe service error.

Attachment reads require ownership or eligibility to review the associated requester under the current hierarchy. Managers cannot list or download peer/administrator leave attachments by changing IDs. General employee documents remain owner/Super Admin protected. Review notifications contain identifiers and generic event text, not private leave reasons. Existing admin-audience notifications remain readable only to Super Admin.
