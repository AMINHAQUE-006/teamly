# Teamly

Employee leave management and workforce availability on the existing Next.js application.

Firebase Authentication manages identity. MongoDB Atlas stores all application records through Mongoose and private file bytes through GridFS. REST endpoints, TanStack Query, the frontend design and customized shadcn components are retained.

See [setup](docs/SETUP.md), [architecture](docs/ARCHITECTURE.md), [migration](docs/MIGRATION.md), [API](docs/API.md) and the [Phase 1 implementation report](docs/IMPLEMENTATION_REPORT.md).

```sh
npm ci
cp .env.example .env.local
# Fill the Firebase identity configuration and MongoDB Atlas connection.
npm run setup:admin
npm run seed:demo
npm run dev
```

MongoDB must support transactions (Atlas or a local replica set). Firestore is only a read-only source for the explicit migration command. The application has no Firestore business-record fallback.

```sh
npm test
npm run test:database
npm run lint
npm run typecheck
npm run security:scan
npm run build
npm run test:integration
```

Database tests start a disposable local replica set. REST integration starts a second disposable replica set and the local Firebase Auth emulator. Neither uses the configured Atlas database. Initial test runs download MongoDB and Firebase CLI binaries.
