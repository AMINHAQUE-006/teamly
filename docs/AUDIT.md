# Phase 1 audit

## Teamly baseline

The original repository had Next.js REST routing, Zod request validation, TanStack Query, customized shadcn UI, Firebase Authentication and separated leave/employee/availability/file services. Firebase Admin Firestore stored root organizations and users plus organization subcollections. Authentication read Firestore membership/employee records. Services used transactional document operations for leave reservations, decisions, department assignments and file associations. Setup, demo seed and integration tests also used Firestore. File bytes already lived in MongoDB GridFS, but their metadata, parents and cleanup markers lived in Firestore.

The migration replaces the storage implementation behind those service contracts. UI files and business-domain calculations are unchanged. Root user pointers become separate Firebase UID mappings and memberships. GridFS metadata and all business records move to MongoDB.

## 