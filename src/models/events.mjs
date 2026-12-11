import { Schema } from "mongoose";
import { schema, key } from "./common.mjs";
export const notificationSchema = schema({
  requestId: String,
  event: String,
  recipientId: String,
  audience: { type: String, required: true },
  message: { type: String, required: true },
  readBy: { type: [String], default: [] },
});
notificationSchema.index({ organizationId: 1, recipientId: 1, createdAt: -1 });
export const auditLogSchema = schema({
  actorId: key,
  action: { type: String, required: true },
  resource: { type: String, required: true },
  resourceId: key,
  changes: Schema.Types.Mixed,
});
auditLogSchema.index({ organizationId: 1, createdAt: -1 });
