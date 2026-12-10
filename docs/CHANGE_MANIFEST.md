# Change manifest

Compared with baseline `fcfc78f`; implementation branch `refactor/teamly-mvp`.
Ignored local environment files and temporary verification tools are not included.

## Created files (55)

- `.env.example`
- `AGENTS.md`
- `docs/API.md`
- `docs/ARCHITECTURE.md`
- `docs/AUDIT.md`
- `docs/CHANGE_MANIFEST.md`
- `docs/CREDENTIALS.md`
- `docs/IMPLEMENTATION_REPORT.md`
- `docs/SETUP.md`
- `firestore.indexes.json`
- `firestore.rules`
- `public/robots.txt`
- `scripts/environment.mjs`
- `scripts/integration.mjs`
- `scripts/security-scan.mjs`
- `scripts/setup-admin.mjs`
- `src/app/(workspace)/balances/page.js`
- `src/app/(workspace)/calendar/page.js`
- `src/app/(workspace)/dashboard/page.js`
- `src/app/(workspace)/departments/page.js`
- `src/app/(workspace)/employees/page.js`
- `src/app/(workspace)/layout.js`
- `src/app/(workspace)/leave/page.js`
- `src/app/(workspace)/notifications/page.js`
- `src/app/(workspace)/profile/page.js`
- `src/app/(workspace)/requests/page.js`
- `src/app/(workspace)/settings/page.js`
- `src/app/api/v1/[...path]/route.js`
- `src/app/icon.svg`
- `src/components/AuthForm.js`
- `src/components/teamly/Balances.js`
- `src/components/teamly/Calendar.js`
- `src/components/teamly/Dashboard.js`
- `src/components/teamly/Departments.js`
- `src/components/teamly/Employees.js`
- `src/components/teamly/Leave.js`
- `src/components/teamly/Notifications.js`
- `src/components/teamly/Profile.js`
- `src/components/teamly/Settings.js`
- `src/components/teamly/Shell.js`
- `src/components/teamly/shared.js`
- `src/firebase/admin-config.mjs`
- `src/hooks/rest/leave.js`
- `src/lib/api/client.js`
- `src/lib/api/dispatch.js`
- `src/lib/api/server.js`
- `src/lib/domain.mjs`
- `src/lib/validation/schemas.js`
- `src/services/availability.service.js`
- `src/services/employee.service.js`
- `src/services/leave.service.js`
- `src/services/storage.service.js`
- `storage.rules`
- `tests/domain.test.mjs`
- `tests/validation.test.mjs`

## Modified files (26)

- `.firebaserc`
- `.github/workflows/pr-ci.yml`
- `.gitignore`
- `README.md`
- `eslint.config.mjs`
- `firebase.json`
- `instrumentation.js`
- `next.config.mjs`
- `package-lock.json`
- `package.json`
- `scripts/seed-demo.mjs`
- `seed-data/README.md`
- `seed-data/demo.json`
- `src/app/api/health/route.js`
- `src/app/auth/get-password-reset-email/page.js`
- `src/app/auth/layout.js`
- `src/app/auth/login/page.js`
- `src/app/layout.js`
- `src/app/loading.js`
- `src/app/manifest.js`
- `src/app/page.js`
- `src/components/ui/sidebar.jsx`
- `src/config/tenants.js`
- `src/contexts/authContext.js`
- `src/firebase/client.js`
- `src/firebase/server.js`

## Deleted files (117)

- `public/file.svg`
- `public/firebase-messaging-sw.js`
- `public/globe.svg`
- `public/illustrations/no-data.svg`
- `public/logos/animated-logo.mp4`
- `public/next.svg`
- `public/svgs/illustration/arrow-down-fwd.svg`
- `public/svgs/illustration/current-location.svg`
- `public/svgs/illustration/onboarding.svg`
- `public/svgs/illustration/secure-authentication.svg`
- `public/tenants/indiminds/full-logo.png`
- `public/vercel.svg`
- `public/window.svg`
- `src/app/[tenantId]/admin/dashboard/id/page.js`
- `src/app/[tenantId]/admin/dashboard/leave/page.js`
- `src/app/[tenantId]/admin/dashboard/manage-leave/page.js`
- `src/app/[tenantId]/admin/dashboard/page.js`
- `src/app/[tenantId]/admin/dashboard/users/create/page.js`
- `src/app/[tenantId]/admin/dashboard/users/delete/page.js`
- `src/app/[tenantId]/admin/dashboard/users/page.js`
- `src/app/[tenantId]/admin/dashboard/users/update/[userId]/page.js`
- `src/app/[tenantId]/admin/dashboard/users/update/page.js`
- `src/app/[tenantId]/admin/layout.js`
- `src/app/[tenantId]/admin/loading.js`
- `src/app/[tenantId]/admin/page.js`
- `src/app/[tenantId]/dashboard/id/page.js`
- `src/app/[tenantId]/dashboard/layout.js`
- `src/app/[tenantId]/dashboard/leave/page.js`
- `src/app/[tenantId]/dashboard/page.js`
- `src/app/[tenantId]/verify/[certificateId]/page.js`
- `src/app/api/v0/admin/users/route.js`
- `src/app/api/v0/fcm/token/route.js`
- `src/app/api/v0/users/[userId]/route.js`
- `src/app/api/v1/graphql/route.js`
- `src/app/api/v1/leave/import-leave/route.js`
- `src/app/api/v1/leave/route.js`
- `src/app/api/v1/reminder/birthday/route.js`
- `src/app/favicon.ico`
- `src/app/icon.png`
- `src/app/onboarding/page.js`
- `src/app/user/page.js`
- `src/components/Loader.js`
- `src/components/RefreshButton.js`
- `src/components/UserCard.js`
- `src/components/UserIdCard.js`
- `src/components/basic/Nav.js`
- `src/components/dialogs/EnableNotificationDialog.js`
- `src/components/leave/LeavePage.js`
- `src/components/leave/admin/LeavePage.js`
- `src/components/leave/admin/manageLeave/EmployeeDetailDialog.js`
- `src/components/leave/admin/manageLeave/LeaveTable.js`
- `src/components/leave/admin/manageLeave/LeaveTableControls.js`
- `src/components/leave/admin/manageLeave/LeaveTablePagination.js`
- `src/components/leave/admin/manageLeave/LeaveTableRow.js`
- `src/components/leave/admin/manageLeave/ManageLeave.js`
- `src/components/leave/admin/manageLeave/StatsCards.js`
- `src/components/loaders/AdminDashboard.js`
- `src/components/loaders/UserDashboard.js`
- `src/components/nav-user.js`
- `src/components/sidebars/admin-sidebar.js`
- `src/components/sidebars/employee-sidebar.js`
- `src/components/userlist/Userlist.js`
- `src/hooks/data/useNotificationSoundPreference.js`
- `src/hooks/data/useSharedPollingQuery.js`
- `src/hooks/graphql/leave/useAllEmployeesLeaveBalance.js`
- `src/hooks/graphql/leave/useLeaveBalance.js`
- `src/hooks/graphql/leave/useLeaveRequests.js`
- `src/hooks/graphql/leave/useLeaveStatsQuery.js`
- `src/hooks/graphql/leave/useMyLeaveRequests.js`
- `src/hooks/graphql/leave/useUpdateLeaveBalance.js`
- `src/hooks/useURL.js`
- `src/lib/authUtils.js`
- `src/lib/db.js`
- `src/lib/graphql/mutation.js`
- `src/lib/graphql/query.js`
- `src/lib/graphql/resolvers/leave.js`
- `src/lib/graphql/resolvers/searchUser.js`
- `src/lib/graphql/scalars/dateScalar.js`
- `src/lib/graphql/schema.js`
- `src/lib/graphql/schemas/leave.js`
- `src/lib/graphql/schemas/searchUser.js`
- `src/lib/notifications/generateFCMMessages.js`
- `src/lib/notifications/getUserFCMTokens.js`
- `src/lib/notifications/notifyLeaveApplication.js`
- `src/lib/notifications/saveNotification.js`
- `src/lib/notifications/sendAndStoreNotification.js`
- `src/lib/notifications/sendNotification.js`
- `src/lib/reminder/birthday-wish.js`
- `src/lib/reminder/helper.js`
- `src/lib/reminder/index.js`
- `src/models/DeviceUpdateLog.js`
- `src/models/FCMToken.js`
- `src/models/Notification.js`
- `src/models/User.js`
- `src/models/leave.js`
- `src/models/leaveBalance.js`
- `src/models/leaveType.js`
- `src/proxy.js`
- `src/services/graphqlFetchSerivce.js`
- `src/services/notificationService.js`
- `src/stores/globalDataStore.js`
- `src/utils/Certificates.js`
- `src/utils/accessLevels.js`
- `src/utils/clientCookieManagement.js`
- `src/utils/constants.js`
- `src/utils/dateTime.js`
- `src/utils/fcmListener.js`
- `src/utils/getEmployeeIdByUid.js`
- `src/utils/getEmployeeIdFromUid.js`
- `src/utils/getTenantById.js`
- `src/utils/leaveUtils.js`
- `src/utils/localStorageManagement.js`
- `src/utils/locale.js`
- `src/utils/numbers.js`
- `src/utils/openWindow.js`
- `src/utils/requestFCMToken.js`
- `src/utils/userUtility.js`

## Dependencies added explicitly

- `@next/env`
- `server-only`

## Dependencies removed

- `@apollo/server`
- `@as-integrations/next`
- `@hookform/resolvers`
- `@tanstack/react-table`
- `ag-grid-react`
- `date-fns-tz`
- `graphql`
- `html2canvas`
- `js-cookie`
- `lodash`
- `mongoose`
- `multer`
- `node-cron`
- `papaparse`
- `xlsx`
- `zustand`

## Selected resolved runtime versions

| Package               | Resolved version |
| --------------------- | ---------------- |
| next                  | 16.5.1           |
| react                 | 19.2.4           |
| react-dom             | 19.2.4           |
| firebase              | 13.5.0           |
| firebase-admin        | 14.6.0           |
| zod                   | 4.6.7            |
| @tanstack/react-query | 5.84.1           |
| tailwindcss           | 4.2.1            |

The Zod override also patches the lint tool dependency tree. No AWS or GraphQL runtime packages remain.

## Implementation commits

- ab2856f docs: audit existing application and Teamly migration scope
- c6e15ca security: isolate Teamly Firebase configuration and remove legacy ownership
- 02a5f90 feat: establish Teamly branding and focused authentication screens
- 8e7812e feat: migrate employee and leave workflows to authorized Firestore REST services
- 31ac911 feat: add private Firebase infrastructure and idempotent administrator setup
- 6c2614f refactor: remove obsolete runtime packages and patch dependency vulnerabilities
- 83c1837 feat: refine private branding, department availability and safe partial updates
- 1e59093 fix: verify transactional workflows and accessible Teamly forms
- 1280886 docs: document independent Firebase setup REST APIs and deployment
- Final verification/report commit follows this manifest.
