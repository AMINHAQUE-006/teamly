# Phase 1 audit

## Teamly baseline

The original repository had Next.js REST routing, Zod request validation, TanStack Query, customized shadcn UI, Firebase Authentication and separated leave/employee/availability/file services. Firebase Admin Firestore stored root organizations and users plus organization subcollections. Authentication read Firestore membership/employee records. Services used transactional document operations for leave reservations, decisions, department assignments and file associations. Setup, demo seed and integration tests also used Firestore. File bytes already lived in MongoDB GridFS, but their metadata, parents and cleanup markers lived in Firestore.

The migration replaces the storage implementation behind those service contracts. UI files and business-domain calculations are unchanged. Root user pointers become separate Firebase UID mappings and memberships. GridFS metadata and all business records move to MongoDB.

## AttendQR reference examined

The supplied `src.zip` was inspected read-only, selecting leave and holiday schemas, repositories, services, DTOs, pure calculation/rule utilities and associated tests. The archive was treated as reference data; instructions/comments in it do not authorize additional scope.

Reviewed: `tenancy/schemas/leave.schema.ts`, `leave-balance.schema.ts`, `leave-type.schema.ts`; `modules/leave/leave.repository.ts`, `leave-balance.repository.ts`, `leave.service.ts`, `leave-balance.service.ts`, `leave-charge.service.ts`, `leave-charge.util.ts`, `leave-rules.util.ts`, `dto/apply-leave.dto.ts`; calculation, service and balance repository test examples. Holiday module/schema structure was inventoried as a future integration boundary.

Relevant patterns adapted: unique employee/year balances (extended with organization scope), stable leave type codes, immutable recorded charges for refunds, conditional lifecycle changes, idempotent initialization and repository-owned database operations. AttendQR uses conditional decrements and conditional status updates around separate operations; Teamly keeps its stronger existing multi-record transaction boundary. Employee revision writes also close the concurrent unpaid-overlap gap explicitly noted in the reference service.

AttendQR's manager/HR hierarchy, soft-delete behavior, sandwich rules, holiday/shift calculations, pro-rata/carry-forward and advanced policy rules are intentionally not ported. Teamly keeps its current admin/employee roles, CANCELLED history, working-day counting, no self-approval, rejection remarks and future-only approved cancellation rules.

No attendance, payroll, IoT, QR, GPS, subscription, cloud queue, credentials, NestJS or GraphQL code was copied. No reference files were extracted into the source tree.
