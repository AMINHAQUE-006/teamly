import { schema, key, name, files, integer } from "./common.mjs";
export const userSchema = schema({ firebaseUid: key }, false);
userSchema.index({ firebaseUid: 1 }, { unique: true });
export const membershipSchema = schema({ firebaseUid: key });
// Phase 1 preserves the existing one-organization-per-Firebase-UID contract.
membershipSchema.index({ firebaseUid: 1 }, { unique: true });
export const employeeSchema = schema({
  uid: key,
  name,
  email: {
    type: String,
    required: true,
    lowercase: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  departmentId: String,
  designation: { type: String, maxlength: 100 },
  role: { type: String, enum: ["admin", "manager", "employee"], required: true },
  employeeIdentifier: String,
  workCalendarId: String,
  active: { type: Boolean, required: true },
  demo: Boolean,
  provisioningPending: Boolean,
  provisioningAttemptId: String,
  provisioningLeaseUntil: String,
  revision: integer(),
  ...files,
});
employeeSchema.pre("validate", function () {
  if (this.uid !== this.recordId)
    this.invalidate("uid", "Firebase UID must match employee record ID.");
});
employeeSchema.index({ organizationId: 1, uid: 1 }, { unique: true });
employeeSchema.index({ organizationId: 1, email: 1 }, { unique: true });
employeeSchema.index({ organizationId: 1, departmentId: 1, active: 1 });
export const departmentSchema = schema({
  name,
  active: Boolean,
  minimumStaffing: integer(0, 10000),
  revision: integer(),
});
