# Teamly

**Plan together. Work better.**

Teamly is a Firebase-first employee leave and department availability MVP owned by
Amin. Administrators manage employees, departments, leave types and balances,
review requests with staffing warnings, and configure organization policies.
Employees request leave, follow decisions, view balances and coordinate absences.
Private files and in-app notifications are included.

JavaScript / Next.js App Router / React / Tailwind/Radix UI / TanStack Query ?
Firebase Authentication / Cloud Firestore / Firebase Storage.

```sh
git clone https://github.com/AMINHAQUE-006/temp.git
cd temp
git switch refactor/teamly-mvp
npm ci
cp .env.example .env.local
# Configure your NEW Firebase project and Amin's real administrator email.
npm run setup:admin
# Optional fictional, non-login demonstration records:
npm run seed:demo
npm run dev
```

On PowerShell, use `Copy-Item .env.example .env.local` instead of `cp` if needed.
Node.js 22 LTS or newer and npm are required. Firebase CLI emulator workflows also
need Java 21. Builds require no Firebase credentials and make no database calls.
Runtime authenticated features require your configured project or all three local
emulators. Blank configuration displays setup instructions on the sign-in page.

Read [setup and deployment](docs/SETUP.md), [REST API](docs/API.md),
[architecture and policies](docs/ARCHITECTURE.md), [credential migration](docs/CREDENTIALS.md),
and [implementation report](docs/IMPLEMENTATION_REPORT.md).

```sh
npm run lint
npm test
npm run security:scan
npm run build
npm start
# With local emulators; see SETUP.md:
npm run test:integration
```

The default policy counts inclusive calendar days, preserving the prior behavior.
Administrators can explicitly choose working weekdays; new requests snapshot the
calculated dates. Paid leave is reserved on submission, refunded on rejection or
cancellation, and never deducted again at approval. See policy details before use.

Production Firebase Storage requires the Blaze billing plan. Free usage allowances
still exist; configure billing alerts and review usage. No paid third-party
services, separate backend, AWS or GraphQL are required.

Future work includes holiday calendars, half days, manager approvals, integrations,
advanced reporting and multi-organization onboarding. These are not part of this MVP.
