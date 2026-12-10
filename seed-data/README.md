# Demo seed data

This fixture adds six sample employee profiles, three leave types, current-year
leave balances, and approved, pending, and rejected leave requests.

## Seed an isolated database

The seeder is a dry run by default. Point `MONGODB_URI_DEMO` at a dedicated
database whose name contains `demo`, `local`, or `test`, then run:

```bash
node scripts/seed-demo.mjs
node scripts/seed-demo.mjs --apply
```

For example, the app can use the same isolated database by setting both
`MONGODB_URI_DEMO` and `MONGODB_URI_INDIMINDS` to that URI in your local
environment. The script upserts only its tagged demo records and refuses to
overwrite a matching non-demo user. It does not delete records or create
Firebase Authentication accounts.

All sample emails use `example.com`; the phone numbers are fictional. User UIDs
follow the app's `<tenantId>-<employeeId>` convention. Set `DEMO_TENANT_ID` if
you want a tenant prefix other than `indiminds`.
