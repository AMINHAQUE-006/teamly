# Credential and ownership migration

No credential values appear in this document. No previous cloud account, database,
GitHub secret store or external administrator infrastructure was accessed.

## Inventory and status

| Name / configuration                                     | Original location and purpose                                                    | Required now?        | Action / replacement / status                                                                                                                                                                   |
| -------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NEXT_PUBLIC_FIREBASE_API_KEY                             | ignored .env; tracked public/firebase-messaging-sw.js; public Web App identifier | Yes                  | Worker removed. Obtain from NEW project > Project settings > Your apps. Put in .env.local/deployment build environment. Public key is not a server secret; restrict APIs/domains appropriately. |
| NEXT_PUBLIC_FIREBASE_PROJECT_ID                          | .env; worker; .firebaserc project alias                                          | Yes                  | Legacy identifiers removed. Use new project ID; match FIREBASE_PROJECT_ID and TEAMLY_ALLOWED_FIREBASE_PROJECT_ID. Original project's fingerprint is blocked.                                    |
| NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN                         | .env; worker; Firebase Auth routing                                              | Yes                  | Replace using new Web App configuration; authorize production and localhost domains in Firebase Auth.                                                                                           |
| NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET                      | .env; worker; file store identifier                                              | Yes for files        | Replace with new project's default Storage bucket. Server validates project ownership by default bucket name.                                                                                   |
| NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID                 | .env; worker; Web App configuration                                              | Web App config       | Replace from new Web App; no messaging permissions requested by Teamly.                                                                                                                         |
| NEXT_PUBLIC_FIREBASE_APP_ID                              | .env; worker; Web App identifier                                                 | Yes                  | Replace from new Web App config.                                                                                                                                                                |
| NEXT_PUBLIC_FIREBASE_FCM_VAPID_KEY                       | .env; push registration                                                          | No                   | Removed; push workers and FCM services removed. Do not configure.                                                                                                                               |
| FIREBASE_PROJECT_ID                                      | .env; Admin SDK target                                                           | Yes                  | New owned project; explicit allowlist match required. No default live project.                                                                                                                  |
| FIREBASE_CLIENT_EMAIL                                    | .env; Admin service account identity                                             | With key-based Admin | New project > service accounts > Firebase Admin SDK; use own dedicated account. Confidential server environment only.                                                                           |
| FIREBASE_PRIVATE_KEY                                     | .env; Admin private credential                                                   | With key-based Admin | Legacy local value removed. Obtain a NEW service account key only if managed identity is unavailable. Inject server-side with escaped newlines; never NEXT_PUBLIC.                              |
| GOOGLE_APPLICATION_CREDENTIALS                           | supported new ADC key-file path                                                  | Optional             | Point outside repository to own secure key, or omit on managed identity. Do not commit the file.                                                                                                |
| TEAMLY_ALLOWED_FIREBASE_PROJECT_ID                       | new independent project safeguard                                                | Yes                  | Repeat the exact new project ID intentionally. Mismatch/retired project fails closed.                                                                                                           |
| TEAMLY_ADMIN_NAME / TEAMLY_ADMIN_EMAIL                   | new administrator bootstrap configuration                                        | Setup only           | Name defaults to Amin; supply Amin's actual email. No password/UID is invented. Live employee role, not name/email comparisons, grants privileges.                                              |
| TEAMLY_ORGANIZATION_ID / TEAMLY_ORGANIZATION_NAME        | new default organization                                                         | Optional             | Default teamly / Teamly. Bootstrap refuses another primary owner and preserves initialized settings.                                                                                            |
| NEXT_PUBLIC_APP_URL                                      | new metadata origin                                                              | Recommended          | Local localhost URL or own deployment URL. Authorize it in Firebase Auth.                                                                                                                       |
| NEXT_PUBLIC_BASE_URL / BASE_URL                          | .env; former application origin                                                  | No                   | Removed; use same-origin REST and NEXT_PUBLIC_APP_URL.                                                                                                                                          |
| NEXT_PUBLIC_TENANTS / NEXT_PUBLIC_BASE_DOMAIN            | .env; tenant subdomain routing                                                   | No                   | Removed with subdomain rewrites. No former tenant domains are needed.                                                                                                                           |
| MONGODB_URI / MONGODB_URI_<TENANT>                       | .env / lib/db.js / old seed; database connection                                 | No                   | MongoDB code/models/seed dependencies removed. No old database read, import, reset or deletion performed.                                                                                       |
| NEXT_PUBLIC_EMULATOR_AUTH_PATH / NEXT_PUBLIC_APP_ENV     | .env; former Auth emulator switch                                                | No                   | Replaced by explicit demo-only full-emulator configuration below.                                                                                                                               |
| BUILD_ENV                                                | .github/workflows/pr-ci.yml; bulk build environment secret                       | No                   | CI no longer writes a secret environment file; builds without credentials. Remove obsolete secret through repository settings if you own it.                                                    |
| Former tenant name/address/logo/subscription/limits      | src/config/tenants.js; public/tenants; UI                                        | No                   | Removed. Trusted organization settings replace static former organization data.                                                                                                                 |
| authToken / fcmToken cookies                             | former auth context and cookie utility                                           | No                   | Removed application-managed cookies; Firebase ID tokens sent via bearer headers.                                                                                                                |
| AWS keys, S3 buckets, SMTP/JWT/webhook/deployment tokens | repository and tracked-history scan                                              | No                   | No active implementation or literal matching secret detected. Nothing to rotate based on this scan alone.                                                                                       |
| FCM, analytics, measurement IDs                          | old worker/config; optional former services                                      | No                   | Push worker removed; no analytics or push service enabled.                                                                                                                                      |

Local emulator names: FIREBASE_AUTH_EMULATOR_HOST, FIRESTORE_EMULATOR_HOST,
FIREBASE_STORAGE_EMULATOR_HOST, NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL. Optional
and development-only. Server requires all three services and a demo-* project to
prevent accidentally falling back to a live service. Do not set in production.

## Exposure and rotation

Initial Git commit `fcfc78f` contains former Firebase public client configuration
in `public/firebase-messaging-sw.js` and the project alias in `.firebaserc`.
The scan detected a Firebase public API key in that worker. It detected no private
key block, AWS access key, GitHub token or literal MongoDB connection URI in the
available tracked history. This is a pattern-based scan, not a guarantee that
unrecognized secrets never existed. `.env` was ignored, never tracked in available
history, and its legacy configuration has been cleared from the working directory.

Public Firebase client identifiers are expected in browser bundles. Their presence
alone is not evidence of a private credential leak. The former owner should review
API restrictions, Auth authorized domains and database/storage rules if needed.
No third-party key was revoked by this migration.

Any confidential values from the old local environment must not be reused. If Amin
owns any previously shared private service-account keys or database credentials,
rotate them in the owning console; then remove/revoke old keys after verifying the
replacement. Keys belonging to others must be handled by their owner, with explicit
authorization. Repository Actions secrets and deployment-provider environment values
were not inspected; review and replace those manually in Amin's own accounts.

## Git hygiene

.env* is ignored except .env.example. Private-key files, service-account patterns,
Firebase local state and debug files are ignored. Never put credentials into seed
fixtures, reports, commits, test output, NEXT_PUBLIC variables or BUILD_ENV secrets.

Run `npm run security:scan` and inspect `git diff --cached --name-only` before pushing.
The scanner reports paths/types without printing matched values. It covers tracked and unignored source, root/hidden configuration, documentation,
public assets, scripts, fixtures, workflows and the lockfile. It is a lightweight check, not a
replacement for repository secret scanning. .env values should be reviewed locally
without posting them in issues or chat.

If a private secret is later found in history: rotate/revoke it first; identify the
commit/path without quoting the value; coordinate with all repository collaborators;
make a secure backup; and plan a git-filter-repo cleanup in a separate clone.
History rewriting and any force push require explicit authorization. No rewrite,
force push, secret revocation or remote push was performed here.

## Administrator initialization

Configure the new project's client/Admin variables and Amin's real email in
.env.local. Run `npm run setup:admin` on a trusted machine with only this project's
credentials. Bootstrap verifies matching project IDs, blocks the retired project,
creates/configures one primary account, writes trusted membership/admin records,
and creates missing default leave types. Re-running preserves settings and prevents
ownership transfer. Set the password through the sign-in page's reset link. No
password or password-reset URL is printed or committed.
