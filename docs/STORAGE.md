# Private files

MongoDB GridFS stores file bytes and Mongoose stores `files` and `fileCleanup` metadata in the same configured database, sharing the server-only connection pool. Employee profile/document links, organization branding and leave attachments are MongoDB records. Firebase Authentication verifies the requesting identity; live membership and employee role determine access.

Existing `/api/v1/files` routes, stable logical IDs, private response headers, format/signature/category validation, upload/replace/delete operations and ownership checks are retained. Transactions publish metadata, parent links and cleanup markers together. GridFS streams run outside transactions and use durable compensation for interrupted uploads or failed physical deletion.

`npm run storage:check` pings MongoDB. `npm run storage:cleanup -- --organization teamly` inspects cleanup work without mutation; append `--apply` to execute eligible work. Replacements use revisions, and cleanup claims cannot delete bytes published by a competing operation. Metadata without a GridFS ID can be viewed and replaced, but downloading its old content requires reupload through the current store.

See [architecture](ARCHITECTURE.md), [setup](SETUP.md) and [migration](MIGRATION.md). Configure `MONGODB_URI`, `MONGODB_DB_NAME`, `MONGODB_BUCKET_NAME` and category byte limits in the server environment. No database URI, provider secret or public storage URL is sent to the browser.
