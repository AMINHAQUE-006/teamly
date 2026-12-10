# Teamly MVP implementation report

Date: 11 December 2026 (Asia/Kolkata). Branch: `refactor/teamly-mvp`.
Baseline: `fcfc78f`. Main was not overwritten. No remote push, force push,
history rewrite, credential revocation or previous infrastructure access occurred.

## Implementation summary

The baseline was an attendance-branded Next.js application with Firebase login,
MongoDB/Mongoose persistence, Apollo GraphQL leave operations, numeric role claims,
a hardcoded former tenant, ID-card/certificate flows and optional push/birthday
infrastructure. Existing leave interactions and inclusive day calculation were
used as the functional baseline.

Teamly now has one JavaScript Next.js application with REST handlers, Firebase
Authentication, Cloud Firestore and private Firebase Storage. Existing Tailwind,
Radix UI components, React and TanStack Query were retained. MongoDB persistence
had to be replaced to meet the Firebase-first requirement; no old data was read,
changed or automatically migrated.

### Available functionality

- Teamly name, tagline, metadata, manifest, SVG icon, authentication and navigation.
- Firebase email/password sign-in, sign-out and password-reset UI; verified bearer
  sessions and trusted live membership/role checks at every protected endpoint.
- Administrator dashboard: active employees/departments, today's approved absences,
  availability, pending requests, upcoming leave and staffing warnings.
- Employee creation, details, search, filtering, department/role assignment, editing,
  activation/deactivation, Auth disabling and token revocation. Primary admin protected.
- Departments with editable minimum staffing, archive/restore and assignment checks.
- Paid/unpaid leave types, yearly balances, initialization, explicit allocation
  adjustments, request submission, reason editing, approval, rejection and cancellation.
- Firestore transactions for paid reservation/refund, overlap protection, status
  changes and notifications. Duplicate decisions never deduct/refund twice.
- A date-range team calendar with department filters, available/unavailable names,
  overlapping approved absences and proposed-request staffing previews.
- Essential in-app submission/decision/cancellation notifications and read state.
- Organization name, time zone, counted weekdays and private logo; employee profile
  editing/images, private employee documents and request attachments.
- Project-validated, idempotent Amin bootstrap and separate optional fictional fixtures.

### Removed functionality

Former tenant identity/address/subscription limits, attendance branding and assets,
ID cards, certificates, birthday jobs, push opt-in/token flows, application-managed
Auth cookies, numeric privilege levels, subdomain rewrites, legacy v0 APIs,
spreadsheet/CSV balance import, obsolete dashboards and navigation were removed.
Apollo/GraphQL runtime code and Mongoose/MongoDB code were removed after REST
replacements were connected. No payroll, QR scanner, billing or forecasting feature
was introduced.

### Remaining manual work

Amin must create and configure a new Firebase project, supply its client/Admin
configuration, initialize his real account, deploy rules/indexes and deploy the app.
The code is implemented and verified locally; a production project was not provisioned
or tested. Production email delivery, cloud IAM, billing, hosting limits, custom
Auth domains and deployed rules still require verification in Amin's own staging
and production environments. No actual administrator password or email value appears
in this report.

## Technical changes

The complete created/modified/deleted file inventory and dependency changes are in
[CHANGE_MANIFEST.md](CHANGE_MANIFEST.md), compared with the original Git baseline.

Key created areas:

| Area                     | Files                                                                                           |
| ------------------------ | ----------------------------------------------------------------------------------------------- |
| REST boundary            | src/app/api/v1/[...path]/route.js; src/lib/api/server.js, dispatch.js, client.js                |
| Services                 | src/services/employee.service.js, leave.service.js, availability.service.js, storage.service.js |
| Validation/domain        | src/lib/domain.mjs; src/lib/validation/schemas.js                                               |
| UI                       | src/components/teamly/_; src/components/AuthForm.js; src/app/(workspace)/_                      |
| Data hooks               | src/hooks/rest/leave.js                                                                         |
| Independent Admin config | src/firebase/admin-config.mjs                                                                   |
| Initialization           | scripts/environment.mjs, setup-admin.mjs; replaced seed-demo.mjs and fixtures                   |
| Infrastructure           | .env.example; firestore.rules; storage.rules; firestore.indexes.json                            |
| Verification             | tests/domain.test.mjs; tests/validation.test.mjs; scripts/integration.mjs; security-scan.mjs    |
| Documentation            | AUDIT.md; SETUP.md; API.md; CREDENTIALS.md; ARCHITECTURE.md; this report and manifest           |

Key modified files include package.json/lockfile, Firebase client/server, auth context,
root/auth layouts and pages, manifest, next.config.mjs, firebase.json, .firebaserc,
.gitignore, ESLint configuration, README and GitHub Actions. Old tenant routes,
GraphQL folders, models, storage-independent legacy helpers and branded public
assets were deleted. Existing UI primitives/styles remain, with a deterministic
sidebar skeleton width fixing the prior lint error. New forms have explicit label
associations and visible loading/error/empty states.

Explicit dependencies added: `@next/env`, `server-only`. Apollo/GraphQL, Mongoose,
spreadsheet/import, cron, cookie and unused table/state/integration packages were
removed; see the manifest for exact names. Firebase and Zod were upgraded to patched
versions after npm audit. A Zod override also covers the lint tool's transitive
copy. Unit tests specifically verify that partial updates cannot introduce defaults.
No framework replacement, TypeScript migration, separate backend, AI service or
extra production infrastructure was added.

## Security and ownership

Legacy local environment values were cleared. The administrator email subsequently
entered in the example file was preserved privately in ignored `.env.local`; the
committed `.env.example` remains blank for that field. All other required project
configuration must still be supplied by Amin. No value is reproduced here.

The former project alias and messaging worker were removed. The original project's
ID is blocked using a non-reversible fingerprint; client/Admin/allowlisted IDs must
match. Emulators require a demo-* project, all three services and documented loopback
addresses. Private Admin credentials are lazy/server-only; builds need none.

API access uses verified Firebase identities, revocation checks, trusted users-to-org
mapping, active employee records and organization-scoped references. Roles, resource
owners and payment/deduction amounts cannot be supplied by employees. Profile
updates cannot change privileges. Primary admin ownership cannot be transferred by
bootstrap or ordinary UI updates. Firestore and Storage deny all direct client
access; Admin SDK authorization is implemented separately in REST.

Private files use server-generated paths, size/type/signature checks, private
metadata, authenticated delivery, no-store caching and ownership checks. No public
download tokens/URLs or presigned URLs are issued. Application code no longer copies
ID tokens to cookies or local storage. Responses are sanitized; static security
headers are included. Bearer-only REST avoids cookie-based CSRF.

### Credential findings and rotation

The detailed name/location/purpose/replacement/status inventory is
[CREDENTIALS.md](CREDENTIALS.md). The available initial Git history contains former
public Firebase configuration in `public/firebase-messaging-sw.js` and `.firebaserc`.
The scanner detected a public Firebase key in that worker; no tracked private key,
AWS access key, GitHub token or literal MongoDB URI matched the scan patterns.
Ignored local environment fields included confidential Admin/database configuration;
those legacy values must not be reused.

No private key was revoked and no external account was inspected. If Amin owns
previously shared confidential credentials, rotate them before use. Former-owner
credentials require the owner's authorized review. Review repository/deployment
secret stores manually; obsolete BUILD_ENV is no longer consumed. Public Firebase
configuration is distinct from private Admin keys and is not itself an Admin secret.
History remains intact; safe cleanup/rotation procedures are documented without
recommending an unauthorized rewrite or force push.

### Administrator initialization

Configure the new project and Amin's real TEAMLY_ADMIN_EMAIL in `.env.local`, then
run `npm run setup:admin`. It validates the project, creates/configures Auth and
trusted membership/admin records, initializes the organization and missing leave
types, and prevents duplicates or primary-owner changes. Use **Forgot your password**
to set a password through Firebase. No password or reset link is logged by bootstrap.
Create employee accounts through Employees and initialize balances explicitly.

## REST migration

All seven legacy queries and seven mutations were reconciled with standard REST:
employee search, own/admin requests, balances, leave types, balance summaries,
application, approval, rejection, cancellation, allocation and initialization.
[API.md](API.md) contains the complete operation-to-endpoint mapping, request bodies,
access rules, filters, pagination and response formats. Old employee REST routes were
also consolidated. Obsolete CSV import/birthday/FCM APIs were deliberately removed.

The six requested leave hook responsibilities are consolidated in
`src/hooks/rest/leave.js`; TanStack Query preserves loading/error states, request
polling, cancellation and mutation invalidation. Native fetch obtains refreshed
Firebase ID tokens and supports JSON, query strings, multipart uploads and private
binary downloads. There are no GraphQL runtime dependencies, endpoints, schemas,
resolvers, scalars or GraphQL fetch wrappers.

## Infrastructure

No active AWS SDK/S3 implementation existed in this checkout, so no AWS account or
file migration was performed. The application now uses Firebase Storage directly
for profiles, branding, documents and leave attachments. No AWS credentials,
configuration or application services are required.

Firebase Authentication, Firestore and Storage are the retained/implemented services.
FCM and its service worker were removed; notifications work in-app without push
configuration. Analytics and OAuth/SMTP providers are unnecessary. Required and
optional environment fields are documented in `.env.example` and SETUP.md.

Firestore single-field equality queries do not currently require composite indexes;
the included index file is intentionally empty. Rules and indexes must be deployed
to the NEW project's explicit --project target. Firebase Storage billing must be
enabled as documented in [Firebase's current requirements](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024).
The documented deployment uses one Next.js-compatible host. CI installs, lints,
tests, scans, audits and builds without private Firebase configuration, and runs
emulator integration verification in a separate job. It does not deploy anything.

## Verification

| Check                             | Result                                                                                                         |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Clean npm ci                      | Passed: clean locked installation completed; zero npm audit findings                                           |
| Production build                  | Passed; 18 static/dynamic route entries generated without live Firebase configuration                          |
| ESLint                            | Passed                                                                                                         |
| Unit tests                        | 19 passed: dates/policy, transitions, balance guards, role/membership, staffing, project safety and validation |
| Local Firebase integration        | 15 checks passed with Auth/Firestore/Storage emulators                                                         |
| Browser workflows                 | Passed seven workflow groups against local emulators; no page runtime errors                                   |
| Responsive/visual review          | Desktop dashboard and 390px mobile calendar rendered and visually inspected; no page overflow                  |
| Source security scan              | Passed; no embedded matching credentials or obsolete runtime packages                                          |
| npm vulnerability review          | 38 initial post-removal advisories reduced to zero by explicit compatible/patched upgrades                     |
| Historical credential scan        | Public worker configuration identified; no matching tracked private credential detected                        |
| Hosted CI / production deployment | Not executed; requires Amin's repository/cloud environment                                                     |

The integration suite verifies repeated bootstrap/seed, JSON 401 responses, role
forgery resistance, concurrent overlap prevention, one paid reservation, staffing
preview, duplicate approval, private calendar data, single refunds/cancellation
history, unpaid rejection, cross-organization isolation, file ownership/type checks,
notification read state, primary-admin protection, deactivation and deny-client rules.
Expected PERMISSION_DENIED output during the rules test is a successful security
assertion. Contention/closed transaction failures return a safe retryable 409.

Browser checks exercised admin login/dashboard, department/employee creation,
balance initialization, employee navigation and leave submission, responsive team
calendar, staffing warning and approval, notifications, logout, cancellation and password-reset request/local code redemption.
All browser identities/passwords were generated for local emulators; none were
logged or committed. Screenshots contain fictional demo information only.

### Known limitations and untested production features

- New project ownership, real IAM permissions, real email delivery/password reset,
  deployed rule enforcement, production Storage billing, quota behavior and hosting
  request limits require staging verification; emulator results do not certify them.
- Files are capped at 5 MiB; the deployment host may enforce a smaller request cap.
  Signature validation is not malware scanning. Operators must assess file handling
  requirements before accepting sensitive production documents.
- Current aggregate reads explicitly reject more than 5,000 records; calendar ranges
  are 93 days (up to one year for request previews). Add indexed pagination/retention
  before expanding beyond a small-organization MVP.
- Leave is full-day, same-year, inclusive by default; configurable weekdays apply
  only to new requests. No holiday, half-day, carry-forward or pro-rata automation.
  Requests cannot overlap. Date/type changes use cancellation and resubmission.
- Administrators cannot approve their own leave. Provision another admin if needed.
- Demo fixture employees have no Auth accounts and cannot sign in; create real
  employees through the UI. Existing external data/files were not imported.
- The security scanner is pattern-based and no external penetration test was performed.

## Manual configuration checklist for Amin

The exact commands and console paths for all 13 steps are in [SETUP.md](SETUP.md).
These remain manual; none were performed against a live Firebase account.

1. Firebase Console > Add project: create an independently owned project.
2. Project settings > Your apps > Web: register Teamly.
3. Authentication > Sign-in method: enable Email/Password; configure domains/templates.
4. Firestore > Create database: choose region and production mode.
5. Storage > Get started: enable Blaze billing and create the default private bucket.
6. Project settings > Web App SDK config: obtain the six public client fields.
7. Configure a managed identity/ADC or a NEW server-only Admin service account key.
8. Copy .env.example to .env.local; set matching client/Admin/allowlisted project IDs
   and Amin's actual email. Keep all private material ignored and server-only.
9. Run `npm run setup:admin`; use the password-reset UI to set Amin's password.
10. Run Firebase CLI login, then deploy included rules/indexes with an explicit NEW
    project ID using the command in SETUP.md; do not deploy test-mode rules.
11. Optionally run `npm run seed:demo` in a development project or demo emulators.
12. Run `npm run dev`; initialize employee balances and review working-day/staffing
    policies. Run lint, tests, security scan and production build.
13. Create the documented Next.js deployment, inject that environment's configuration,
    authorize its domain, deploy, and run the staging acceptance checklist.

## Acceptance status and roadmap

Application implementation is complete for the requested MVP and verified locally.
Independent branding, secure role/organization handling, REST, Firebase services,
admin bootstrap, leave management, departmental availability and staffing warnings
are implemented. Operational acceptance (independently provisioned project, Amin's
live admin account and deployment) remains pending the explicit manual steps above.

Multi-level/manager approvals, advanced policies/holidays, forecasting, automated
recommendations, calendar/email/Teams/Slack integrations, advanced reporting/audit
logs, multiple-organization onboarding, mobile apps, billing, enterprise SSO and
advanced analytics remain outside this release. Organization-scoped services and
separated business modules leave room for them without implementing them prematurely.
