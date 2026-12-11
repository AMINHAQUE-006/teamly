# Roles and permissions

MongoDB employee records are authoritative on every authenticated request. Firebase verifies identity and revocation; frontend fields and custom claims never grant roles. Exactly three canonical roles exist.

| Internal value | Display name | Rank |
| --- | --- | ---: |
| admin | Super Admin | 100 |
| manager | HR / Manager | 50 |
| employee | Employee | 10 |

Ranks restrict hierarchical operations; explicit permission membership controls features. Unknown roles have no permissions. Disabled actors are denied.

| Permission / operation | Super Admin | HR / Manager | Employee |
| --- | --- | --- | --- |
| employees.view | Full administration view | Read-only directory | No |
| employees.create / employees.modify / roles.assign | Yes | No | No |
| departments.view | Yes | Yes | Lookup for own team/calendar |
| departments.manage | Yes | Yes | No |
| leave.apply | Personal | Personal | Personal |
| leave.review | Employee and Manager owners | Employee owners only | No |
| leaveTypes.manage | Yes | Yes | No |
| balances.viewOwn | Yes | Yes | Yes |
| balances.manage | All allocations | Employee allocations only, excluding self | No |
| holidays.view | All scopes | All scopes | Applicable personal scopes |
| holidays.manage | Yes | Yes | No |
| availability.view | Organization | Organization | Own department |
| dashboard.operational | Organization | Authorized operational scope | No; personal metrics |
| settings.manage | Yes | No | No |
| audit.view | Yes | No | No |
| ai.query / Teamly Intelligence | Yes | Yes | No |
| profile.manage / password change | Own profile | Own profile | Own profile |

The shared configuration is `src/lib/rbac.mjs`. Helpers include hasPermission, requirePermission, getRoleRank, canReviewLeave, canManageUser and canManageBalance. Navigation is generated from that configuration. Shell route checks are independent of link visibility. REST and service checks remain authoritative even if a stale browser shows a previously permitted action.

A review requires an active same-organization actor with leave.review, a distinct requester with lower current role rank, and pending status. The actor and requester are reread and revision-locked inside the decision transaction, preventing role changes racing with approval. No peer review or self-review exists. Super Admin leave has no reviewer under the default strict policy. Managers review employees organization-wide.

Only Super Admin may change user accounts or role assignments. The existing primary administrator and the acting administrator's own access remain protected from deactivation/demotion. Managers cannot modify accounts, own allocations, other managers' allocations or Super Admin allocations. Allocation initialization follows the same restrictions as adjustments.

Private reasons and attachments are visible to the owner or an eligible reviewer. Attachment authorization resolves the associated request and current requester record; guessed request/file IDs or forged role parameters do not grant access. Ordinary employee documents remain owner/Super Admin protected. Calendar output contains names/counts and no leave reasons. Audit records contain changed field names rather than credentials or copied reasons.

Existing admin and employee records retain their roles. Manager assignment is explicit; neither migration nor seed reruns promote existing users. No Firebase UID replacement or organization ownership change is required.
