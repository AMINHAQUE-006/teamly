# Leave approval workflow

My Leave is personal for every role. Leave Requests is an operational review queue for HR / Manager and Super Admin. The pages use separate components and shared application, preview, table, filters, details and review dialogs; there is no review flag controlling one oversized page.

| Requester's current MongoDB role | Eligible reviewers |
| --- | --- |
| Employee | HR / Manager or Super Admin |
| HR / Manager | Super Admin |
| Super Admin | None under the strict higher-rank default |

Self-review and equal-rank review are always denied. One eligible reviewer completes the decision; an HR approval never needs a second Super Admin approval. The UI explains the Super Admin leave limitation.

## Lifecycle and integrity

Submission validates a date-only range, current calendar/holiday policy, active leave type, absence overlap and available paid balance. It stores PENDING, chargedDates, holiday snapshot, days, annual balance year and reserved state in one MongoDB transaction. Unpaid requests still participate in overlap serialization. Employee and organization revisions coordinate concurrent submissions, role changes and holiday/working-day edits.

Approving transitions only PENDING to APPROVED; it does not deduct a second time. Rejecting transitions only PENDING to REJECTED and refunds a paid reservation once. Rejection requires nonempty remarks. Cancellation belongs only to the requester, for PENDING or APPROVED before its start date; it refunds once and retains history. Reason editing belongs only to the pending request's author. Started approved leave and terminal requests cannot be cancelled. Authorization is repeated in services; arbitrary IDs and direct REST calls cannot bypass it.

Decisions reread and revision-lock the actor and requester in the transaction, validate current roles/active accounts/organization and status, and update the request, reservation/refund and notifications atomically. Concurrent reviewers conflict on the request and target/reviewer records. Retries see the updated status; repeated approval/rejection/cancellation is rejected. Allocation changes cannot erase outstanding reservations.

New decisions append actor ID/name/role, action, timestamp and remarks. reviewerRole and decisionAt accompany the existing processedBy, approvedBy/approvedOn and rejectedBy/rejectedOn fields. Historical records without the new fields remain readable. Audit events remain transactional and do not copy reasons or credentials.

## Queries, details and UI

MongoDB matches organization, joins the current employee record, excludes self/peers/higher roles, applies status/type/employee/department/date/name filters and only then counts and paginates. Sorting is stable with an ID tie breaker. Reviewer summaries share the authorized filters but ignore the active status tab. The pending tab is the default. Personal queries use mine=true; employees cannot supply another owner ID to escape that scope. Tests cover more than 5,000 records.

Details show employee role/department/designation, reason, dates, charges, recorded holidays, current balance, private attachments, legacy decision fields, new decision history and reviewer remarks. Server-provided action flags control presentation; the server revalidates every mutation. Approve/reject opens a confirmation dialog with department staffing preview; rejection needs a reason. Cancellation has its own confirmation. Mutations disable repeat submission, refresh request lists/counts/balances/availability/notifications, and preserve filters/page state.

Employee submission sends individually addressed generic notifications to eligible managers and administrators. Manager submission sends to administrators only. Decisions notify the requester. Cancellation notifies current eligible participants and the requester. Tasks are never addressed to their own requester. Notification bodies and availability summaries contain no private reason.

A broader read-only Super Admin history of equal-rank administrator leave is not enabled. The default review API remains confined to strict hierarchical scope. Optional holidays, half days and sequential approvals do not create additional approval stages.
