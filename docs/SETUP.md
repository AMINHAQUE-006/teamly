# Teamly setup

## Requirements

Node.js 22 or newer, an independently owned Firebase project for Authentication, and MongoDB Atlas or a MongoDB replica set. All server code runs in the existing Next.js Node runtime. A standalone MongoDB server does not provide the required transaction guarantees.

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local` and fill in public Firebase Web configuration.
3. Set matching `FIREBASE_PROJECT_ID`, `TEAMLY_ALLOWED_FIREBASE_PROJECT_ID` and `NEXT_PUBLIC_FIREBASE_PROJECT_ID`. Supply server Firebase credentials using ADC or both server credential fields. Keep key files outside the repository.
4. Set server-only `MONGODB_URI`, `MONGODB_DB_NAME` and optionally `MONGODB_BUCKET_NAME`. The same database stores application collections and GridFS.
5. Set `TEAMLY_ORGANIZATION_ID`, `TEAMLY_ORGANIZATION_NAME`, `TEAMLY_ADMIN_EMAIL` and optionally `TEAMLY_ADMIN_NAME`.
6. Optionally supply `TEAMLY_ADMIN_PASSWORD` (at least 12 characters) for a newly created identity. Otherwise use Firebase Forgot Password. The password is never logged and reruns never reset an existing account's password.
7. For a new installation, run `npm run setup:admin`. It creates missing indexes, the organization, UID mapping, membership, employee and default PL/SL/LWP types. Existing administrator ownership is protected; another email cannot take over an organization. Reruns preserve business records.
8. Optionally run `npm run seed:demo`. Fixtures are fictional and create no Firebase accounts. Reruns insert only missing fixture records and reject collisions with non-demo IDs. Do not seed into an organization being reconciled against Firestore until cutover is verified.
9. Run `npm run dev`, or `npm run build` followed by `npm start`.

For an existing Firestore installation, follow [MIGRATION.md](MIGRATION.md) before running initialization/seeding. Do not initialize a competing organization before importing its ownership records.

## Verification

`npm run storage:check` checks MongoDB connectivity without changing records. `npm run db:indexes` creates missing application indexes without removing existing indexes.

```sh
npm test
npm run test:database
npm run lint
npm run typecheck
npm run security:scan
npm run build
npm run test:integration
```

`test:database` always starts a disposable local MongoDB replica set; it does not read `.env` or use Atlas. `test:integration` builds the app and starts a disposable replica set and Firebase Auth emulator on localhost:9099. Its HTTP server uses localhost:3018. Initial runs need network access for public testing binaries. The integration runner overrides all identity and database targets before spawning initialization scripts or the app.

The development Auth emulator needs matching `demo-*` project IDs and `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`. Set the public Auth emulator URL for browser testing. Firestore emulator configuration is only used for migration rehearsal.

## Operations

Restart Next.js after changing the MongoDB target. Run setup/index creation before serving traffic. Give the server database-scoped permissions to the selected database, including its GridFS collections; the client never receives MongoDB credentials. MongoDB connection errors expose a safe service error, not the URI.

Run file cleanup first as a dry run:

```sh
npm run storage:cleanup -- --organization teamly
npm run storage:cleanup -- --organization teamly --apply
```

The cleanup command is an explicit deletion operation on orphaned file bytes and metadata. Schedule it only under the operator's normal retention process. The migration command never deletes Firestore data or file bytes.
