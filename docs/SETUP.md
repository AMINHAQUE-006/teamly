# Configure and deploy Teamly

These steps are manual configuration for Amin's own accounts. No live project was
created, modified or deployed during migration. Never reuse the former project's
service account, organization, bucket or database.

## Prerequisites and installation

Install Node.js 22 LTS (or newer supported LTS), npm, Git, and Java 21 for local
emulators. Clone the repository, switch to `refactor/teamly-mvp`, then run `npm ci`.
Use a Firebase CLI through npx; a global CLI installation is unnecessary.

## 1. Create a new Firebase project

Open [Firebase Console](https://console.firebase.google.com/), choose **Add project**,
and create a project in Amin's Google account. Choose and record a new project ID.
Analytics is optional and unused by Teamly. Keep development and production projects
separate. Configure budget alerts in the project's linked Cloud Billing account.

## 2. Register a Firebase Web App

Project settings > General > Your apps > Web (`</>`). Register Teamly and copy its
SDK configuration locally. Firebase Hosting setup is unnecessary for the documented
Next.js deployment. No old application ID or Firebase alias is needed.

## 3. Enable Authentication

Build > Authentication > Get started > Sign-in method > Email/Password > Enable.
Keep email-link and other providers disabled unless separately required. Under
Settings > Authorized domains add localhost for local development and the exact
production host after deployment. Configure password-reset email templates and
sender name as Teamly. Enable email enumeration protection and a password policy
in the Firebase console where available. Teamly creates accounts server-side;
public sign-up UI is intentionally absent. Unprovisioned Auth users have no app access.

## 4. Create Cloud Firestore

Build > Firestore Database > Create database. Choose a suitable region near your
users and deployment. Use the default database in production mode. Teamly stores
organization-scoped collections and uses Firebase Admin on the server. Browser
reads/writes are denied by the included rules. No MongoDB instance is required.

## 5. Configure Firebase Storage

Build > Storage > Get started. Link billing and enable the Blaze plan, then create
the project's default bucket in an appropriate region. Copy the exact bucket name
from Firebase (new buckets generally end with `.firebasestorage.app`). Never make
objects public. Teamly supports its configured project's default bucket only.

Firebase Storage currently requires Blaze; no-cost usage can remain available,
but usage above allowances is billed. Review [Firebase's billing requirements](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)
and set budget alerts. Alerts do not cap spending.

## 6. Obtain client configuration

Project settings > General > Your apps > Teamly > SDK setup and configuration.
Fill the six NEXT_PUBLIC_FIREBASE_* fields from the Web App config. These identify
your app publicly and are not confidential Admin keys. Use the actual project ID
for NEXT_PUBLIC_FIREBASE_PROJECT_ID. Set NEXT_PUBLIC_APP_URL to your local or
production origin. Changing NEXT_PUBLIC values requires rebuilding the application.

## 7. Configure Admin credentials

Prefer managed [Application Default Credentials](https://firebase.google.com/docs/admin/setup)
on a deployment with a suitable identity. Grant that identity only the Firebase
Auth user-management, Firestore and Storage permissions the app needs for this
project. Avoid organization-wide/Owner privileges for runtime identities.

On Vercel or a local machine without a managed identity: Project settings > Service
accounts > Firebase Admin SDK > Generate new private key. Store the downloaded file
outside the repository. Copy its client_email and private_key into server-only
FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY. Use quoted `\n` newline escapes in
.env.local; deployment secret stores may use actual multiline values. Alternatively
set GOOGLE_APPLICATION_CREDENTIALS to the external file path for local ADC and leave
the two inline credential variables empty. Do not configure both styles needlessly.
Use your new project's service account only. Never use NEXT_PUBLIC for Admin keys.

## 8. Create the local environment file

```sh
cp .env.example .env.local
```

PowerShell: `Copy-Item .env.example .env.local`. Fill client configuration, set
FIREBASE_PROJECT_ID, and intentionally repeat that ID as
TEAMLY_ALLOWED_FIREBASE_PROJECT_ID. All three project variables must match; the
retired project's fingerprint is rejected. Configure Admin credentials, Amin's
actual TEAMLY_ADMIN_EMAIL, and optionally organization ID/name. The name defaults
to Amin. Do not create a password variable. .env.local is ignored by Git.

The previous ignored .env was cleared. Never restore its credentials. No environment
variables are needed to run lint, unit tests, security scan or build. Authenticated
runtime functionality requires a configured Firebase project or full demo emulators.

## 9. Initialize Amin's administrator account

```sh
npm run setup:admin
```

The script loads .env.local, validates project consistency, and creates trusted
organization membership and the primary admin record. It creates default planned,
sick and unpaid leave types without overwriting existing types. Re-running is safe;
changing the configured primary administrator is refused. It does not set or log a
password. Start the app, select **Forgot your password**, enter Amin's configured
email, and follow Firebase's email to set a strong password. Then sign in.

For other accounts, use Employees > Create employee. Have each employee request
its own password reset, then initialize the appropriate year's balances in Leave
balances. Account creation and balance allocation are separate explicit operations.
Assign all staff to departments and set their minimum staffing requirements.

## 10. Deploy security rules and indexes

From a trusted terminal signed in to Amin's account:

```sh
npx --yes firebase-tools login
npx --yes firebase-tools deploy --only firestore:rules,firestore:indexes,storage --project YOUR_NEW_PROJECT_ID
```

Replace the placeholder with the same independently owned project ID. .firebaserc
has no default live alias; always pass --project. These commands deploy only rules
and indexes, not an app or functions. Review them before running. Current queries
need single-field indexes only; the composite index file is intentionally empty.
Keep the included deny-client-access rules; Admin SDK authorization lives in REST.
Do not deploy permissive test-mode rules to production.

## 11. Optionally seed demo data

```sh
npm run seed:demo
```

Run setup:admin first. The seed uses only fictional `.invalid` employees and creates
missing deterministic records in one transaction; existing records are preserved.
No demo Authentication accounts or passwords are created. Demo employees cannot
sign in; create real accounts through Employees for actual use. Demo examples show
pending, approved, rejected, upcoming leave and a department staffing warning.
Seeding is optional; use a development project/emulator for demonstrations.

## 12. Run locally and verify

```sh
npm run dev
# Open http://localhost:3000
npm run lint
npm test
npm run security:scan
npm run build
npm start
```

Default leave policy counts inclusive calendar days. In Settings explicitly select
weekdays if required before taking real requests. Existing requests preserve their
charged dates. No holiday/half-day/pro-rata/carry-forward automation is enabled.
Administrators cannot approve their own leave; create a second administrator if needed.

For credential-free emulator development, configure .env.local using a demo project:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=demo-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=localhost
NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-teamly
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=demo-teamly.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=000000000000
NEXT_PUBLIC_FIREBASE_APP_ID=demo-app
FIREBASE_PROJECT_ID=demo-teamly
TEAMLY_ALLOWED_FIREBASE_PROJECT_ID=demo-teamly
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199
NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL=http://127.0.0.1:9099
# Fill your chosen local-test admin email. Leave all Admin key/ADC fields empty.
```

These are non-secret local demo identifiers, not production credentials. Run
`npm run emulators` in one terminal, then setup:admin, optional seed:demo and dev in
another. Auth emulator displays password-reset URLs locally rather than sending
email. Do not share local reset URLs or use real private data in emulators.

`npm run test:integration` starts auth/firestore/storage emulators for the demo-teamly
project, runs a credential-free production build, then runs API integration checks.
The integration script creates data only under its test organizations and refuses
live configuration. The CLI may need network access to download emulator binaries.
Use no --import/--export with production data. Emulator state is disposable.

## 13. Deploy the application

Use one Vercel project linked to Amin's repository/implementation branch. Framework:
Next.js; Node.js 22; install `npm ci`; build `npm run build`. Add the required client
and server configuration in the project's environment settings; use separate values
for Preview and Production. Do not upload .env files, Admin JSON files or BUILD_ENV.
Do not set emulator variables on Vercel. Deploy after review; deployment is a manual
account operation and was not performed by the migration.

Set NEXT_PUBLIC_APP_URL to the deployment origin and rebuild. Add the host to
Firebase Auth Authorized domains and verify reset-link delivery. Deploy Firebase
rules/indexes to that environment's project. Run setup:admin from a trusted local
terminal with that environment's configuration. Validate login/logout/reset,
admin/employee permissions, request decisions, balance refunds, staffing warnings
and private uploads on your own staging environment before inviting employees.

Vercel request limits may be smaller than Teamly's 5 MiB file cap. Choose an
appropriate deployment plan/Node host or a smaller operational upload limit; test
file uploads on the chosen host. A file or PDF document must never become public.
Avoid scheduling deployment to any former Firebase or hosting account.

## Troubleshooting and operating costs

- Blank config: sign-in screen points to setup. Check all client fields and rebuild.
- Project mismatch/retired project: check the three IDs and use a NEW project.
- Initialization failure: check Amin's email, ownership, Admin credential style,
  Firebase services and matching bucket. Errors redact confidential details.
- Permission denied: provision membership with setup:admin or Employees, check
  active status and sign out/in. Numeric role claims do not grant access.
- No balances: initialize that employee/year; create or unarchive leave types first.
- Approval fails: cannot review self, inactive staff, or non-pending requests.
- Storage 402/403: verify Blaze billing, bucket, runtime permissions and rule deploy.
- Direct SDK reads fail: expected. Use authenticated REST, including downloads.
- Emulator startup: Java 21 and free ports 8080, 9099, 9199 are required.
- Aggregate capacity error: current MVP rejects internal queries exceeding 5,000
  records. Add indexed paging/retention before growing past that limit.

Firestore/Auth/Storage and Vercel have quotas and billing. Review each provider's
current pricing, choose nearby regions, configure alerts, and monitor authenticated
API traffic. CI never deploys and needs no Firebase credentials. Keep secure backups
and recovery procedures in Amin's own project; no old records or files were migrated.
