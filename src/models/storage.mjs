import { schema, key, integer } from "./common.mjs";
export const fileSchema = schema({
  ownerId: key,
  purpose: {
    type: String,
    enum: ["branding", "profile", "attachments", "medical", "documents"],
    required: true,
  },
  requestId: String,
  provider: String,
  gridfsId: { type: String, match: /^[a-f0-9]{24}$/ },
  objectPath: String,
  revision: integer(),
  state: { type: String, enum: ["uploading", "ready", "failed", "deleting"] },
  name: { type: String, required: true, maxlength: 255 },
  contentType: { type: String, required: true },
  size: { ...integer(1, 26214400), required: true },
});
fileSchema.index({ organizationId: 1, ownerId: 1, state: 1 });
fileSchema.index({ organizationId: 1, gridfsId: 1 });
export const fileCleanupSchema = schema({
  logicalFileId: key,
  gridfsId: { type: String, required: true, match: /^[a-f0-9]{24}$/ },
  reason: { type: String, required: true },
  notBefore: { type: String, required: true },
  state: { type: String, enum: ["cleaning"] },
});
fileCleanupSchema.index({ organizationId: 1, notBefore: 1 });
