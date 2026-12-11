# Demo fixtures

`npm run seed:demo` inserts fictional departments, employees, balances and leave requests into the configured MongoDB organization after administrator setup. It creates no Firebase identities. Records use stable IDs and a seed marker. Reruns preserve existing records; collisions with non-demo records abort the transaction. Do not run this against an organization under Firestore migration reconciliation until cutover is accepted.
