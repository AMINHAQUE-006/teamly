# Holiday management

The existing `src/models/calendar.mjs` holiday collection is extended in place. Holidays contain organization ID, name, date, description, category, scope, selected department IDs or calendar ID, active state, creator/updater and timestamps. Dates are real YYYY-MM-DD values in the organization's date-only business domain, not browser-local timestamps.

Categories are public, company and optional. Public/company holidays are non-working when applicable. Optional holidays are informational and continue to be charged when they fall on working weekdays; there is no employee selection or entitlement mechanism in this phase.

Scopes are the entire organization, selected departments, or one work calendar. Work calendar weekdays override organization weekdays for assigned employees when that calendar is active. Legacy calendarId-only holidays retain calendar scope; otherwise missing scope means organization-wide. A canonical sorted scopeKey and compound unique index prevent duplicate definitions for a date/scope. Additional date/active/department/calendar indexes support lookup. Existing installations must use the [index migration](MIGRATION.md).

All endpoints are organization-scoped under `/api/v1/holidays`. Super Admin and HR / Manager create, partially update or deactivate holidays. Employees can only read holidays applicable to their current department/calendar. GET supports year, month, date range, category, department, active, literal search and database pagination. DELETE is a soft deactivation. Creator/updater identifiers are assigned on the server.

The `/holidays` page reuses Teamly headers, cards, table, inputs, badges, dialogs and confirmation components. It provides year/search/category/department/status filters, upcoming holidays, details and authorized create/edit/deactivate actions. Errors, loading and empty states use the shared components. Employees receive no management actions. Team calendar/availability rows distinguish non-working days and named holidays. Personal dashboards and leave applications show upcoming/applicable holidays; the leave preview lists holidays within the selected range.

## Leave calculation

1. Read the employee, organization and active applicable calendar inside submission's transaction.
2. Read active holiday definitions within the requested range.
3. Enumerate date-only dates and remove non-working weekdays.
4. Remove applicable public/company holiday dates once; optional holidays remain chargeable.
5. Reject a range with no chargeable day.
6. Validate the paid balance, store chargedDates and applicableHolidays, and reserve only charged days.

The preview endpoint reports the calendar-day count, non-working dates, applicable holidays, chargeable dates/days, available and remaining balance. It does not reserve leave. Submission always recalculates; client durations are rejected. Cross-year requests must be split, preserving the existing annual balance contract.

Holiday/organization revisions serialize changes against new submissions. Existing chargedDates and reservations are immutable under holiday CRUD. A mutation returns a conservative count of pending/approved requests overlapping either old or new dates, plus a warning. The count intentionally includes potentially unaffected scopes so it does not miss an impact. It is an operator review aid, not an automatic reconciliation. Any financial/day adjustment uses the existing explicit audited balance operation subject to reservation protection; no hidden request/balance rewrite occurs.

An organization-wide non-working holiday does not produce an ordinary staffing shortage. Availability uses employee calendars and applicable holiday scopes to distinguish working staff from the total department headcount. Pending requests remain advisory; staffing warnings do not impose a new mandatory rejection rule.
