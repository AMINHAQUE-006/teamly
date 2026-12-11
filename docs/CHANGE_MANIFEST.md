# Phase 1 change manifest

Branch: `refactor/teamly-mongodb-foundation`.

The existing frontend pages, components, styling and TanStack Query hooks were preserved. Changes are concentrated in database access, services, scripts and documentation.

## Database, models and repositories

- [src/lib/db/config.mjs](../src/lib/db/config.mjs)
- [src/lib/db/connection.mjs](../src/lib/db/connection.mjs)
- [src/migrations/firestore.mjs](../src/migrations/firestore.mjs)
- [src/models/calendar.mjs](../src/models/calendar.mjs)
- [src/models/common.mjs](../src/models/common.mjs)
- [src/models/events.mjs](../src/models/events.mjs)
- [src/models/identity.mjs](../src/models/identity.mjs)
- [src/models/index.mjs](../src/models/index.mjs)
- [src/models/leave.mjs](../src/models/leave.mjs)
- [src/models/organization.mjs](../src/models/organization.mjs)
- [src/models/storage.mjs](../src/models/storage.mjs)
- [src/repositories/database.mjs](../src/repositories/database.mjs)

## Runtime API and services

- [src/firebase/admin-config.mjs](../src/firebase/admin-config.mjs)
- [src/firebase/server.js](../src/firebase/server.js)
- [src/lib/api/dispatch.js](../src/lib/api/dispatch.js)
- [src/lib/api/server.js](../src/lib/api/server.js)
- [src/lib/storage/mongodb.mjs](../src/lib/storage/mongodb.mjs)
- [src/services/administrator.mjs](../src/services/administrator.mjs)
- [src/services/authentication.mjs](../src/services/authentication.mjs)
- [src/services/availability.service.js](../src/services/availability.service.js)
- [src/services/employee.service.js](../src/services/employee.service.js)
- [src/services/leave.service.js](../src/services/leave.service.js)
- [src/services/storage.core.mjs](../src/services/storage.core.mjs)

## Initialization, migration and verification scripts

- [scripts/db-indexes.mjs](../scripts/db-indexes.mjs)
- [scripts/environment.mjs](../scripts/environment.mjs)
- [scripts/integration.mjs](../scripts/integration.mjs)
- [scripts/migrate-firestore.mjs](../scripts/migrate-firestore.mjs)
- [scripts/run-integration.mjs](../scripts/run-integration.mjs)
- [scripts/security-scan.mjs](../scripts/security-scan.mjs)
- [scripts/seed-demo.mjs](../scripts/seed-demo.mjs)
- [scripts/setup-admin.mjs](../scripts/setup-admin.mjs)
- [scripts/storage-cleanup.mjs](../scripts/storage-cleanup.mjs)

## Tests

- [tests/database.integration.mjs](../tests/database.integration.mjs)
- [tests/mongodb.test.mjs](../tests/mongodb.test.mjs)
- [tests/storage.test.mjs](../tests/storage.test.mjs)

## Configuration and documentation

- [.env.example](../.env.example)
- [README.md](../README.md)
- [docs/API.md](../docs/API.md)
- [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md)
- [docs/AUDIT.md](../docs/AUDIT.md)
- [docs/CHANGE_MANIFEST.md](../docs/CHANGE_MANIFEST.md)
- [docs/CREDENTIALS.md](../docs/CREDENTIALS.md)
- [docs/IMPLEMENTATION_REPORT.md](../docs/IMPLEMENTATION_REPORT.md)
- [docs/MIGRATION.md](../docs/MIGRATION.md)
- [docs/SETUP.md](../docs/SETUP.md)
- [docs/STORAGE.md](../docs/STORAGE.md)
- [package-lock.json](../package-lock.json)
- [package.json](../package.json)
- [seed-data/README.md](../seed-data/README.md)
