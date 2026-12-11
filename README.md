# Teamly

Employee leave management and workforce availability on the existing Next.js application.

Firebase Authentication manages identity. MongoDB Atlas stores all application records through Mongoose and private file bytes through GridFS. REST endpoints, TanStack Query, the frontend design and customized shadcn components are retained.

See [setup](docs/SETUP.md), [architecture](docs/ARCHITECTURE.md), [migration](docs/MIGRATION.md), [API](docs/API.md) the [RBAC policy](docs/RBAC.md), [holiday management](docs/HOLIDAY_MANAGEMENT.md), [leave approval workflow](docs/LEAVE_APPROVAL_WORKFLOW.md) and [Phase 2 implementation report](docs/PHASE_2_IMPLEMENTATION_REPORT.md).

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
npm run typecheck:design-system
npm run security:scan
npm run build
npm run test:integration
```

Database tests start a disposable local replica set. REST integration starts a second disposable replica set and the local Firebase Auth emulator. Neither uses the configured Atlas database. Initial test runs download MongoDB and Firebase CLI binaries.

## Workforce management

Exactly three roles are supported: `admin` (Super Admin), `manager` (HR / Manager), and `employee`. Super Admin creates accounts with unique initial passwords. All roles can change their own password in My Profile using Firebase reauthentication. Managers handle operational departments, employee leave reviews, employee allocations, leave types, holidays and availability; privileged accounts, roles, security settings and audit logs remain restricted.

My Leave always shows personal requests. Leave Requests joins current MongoDB employee roles and restricts the review queue before database pagination and counts. Only a strictly higher role can review; Super Admin leave has no eligible reviewer under the default policy. Holidays are date-only and scope-aware; public/company holidays reduce new leave charges while optional holidays are informational. Historical charge snapshots remain intact.

Existing MongoDB installations should review the dry-run holiday/index migration in [MIGRATION.md](docs/MIGRATION.md). No migration, production seeding or password reset runs automatically.
