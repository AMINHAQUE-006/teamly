import { Schema } from "mongoose";
import { schema, key, name, integer, dateOnly } from "./common.mjs";
const code = { type: String, required: true, match: /^[A-Z][A-Z0-9_]{0,15}$/ };
export const leaveTypeSchema = schema({
  name,
  code,
  yearlyQuota: { ...integer(0, 366), required: true },
  paid: { type: Boolean, required: true },
  active: { type: Boolean, required: true },
});
leaveTypeSchema.index({ organizationId: 1, code: 1 }, { unique: true });
export const leaveRequestSchema = schema({
  employeeId: key,
  employeeName: name,
  departmentId: String,
  leaveTypeCode: code,
  leaveStartDate: { ...dateOnly, required: true },
  leaveEndDate: { ...dateOnly, required: true },
  chargedDates: { type: [dateOnly], required: true },
  days: { ...integer(1, 366), required: true },
  year: { ...integer(2000, 2200), required: true },
  type: { type: String, enum: ["PAID", "UNPAID"], required: true },
  paid: { type: Boolean, required: true },
  reserved: { type: Boolean, required: true },
  status: {
    type: String,
    enum: ["PENDING", "APPROVED", "REJECTED", "CANCELLED"],
    required: true,
  },
  reason: { type: String, required: true, maxlength: 1000 },
  remarks: { type: String, maxlength: 500 },
  processedBy: String,
  reviewerRole: { type: String, enum: ["admin", "manager", "employee"] },
  decisionAt: String,
  decisions: { type: [Schema.Types.Mixed], default: undefined },
  applicableHolidays: { type: [Schema.Types.Mixed], default: undefined },
  approvedBy: String,
  approvedOn: String,
  rejectedBy: String,
  rejectedOn: String,
  attachmentFiles: { type: Schema.Types.Mixed, default: undefined },
});
leaveRequestSchema.pre("validate", function () {
  if (
    this.leaveEndDate < this.leaveStartDate ||
    this.year !== Number(this.leaveStartDate?.slice(0, 4)) ||
    this.leaveStartDate?.slice(0, 4) !== this.leaveEndDate?.slice(0, 4)
  )
    this.invalidate("leaveEndDate", "Invalid leave range or year.");
  if (
    this.days !== this.chargedDates.length ||
    new Set(this.chargedDates).size !== this.days ||
    this.chargedDates.some(
      (d) => d < this.leaveStartDate || d > this.leaveEndDate,
    )
  )
    this.invalidate(
      "chargedDates",
      "Charge snapshot must match days and range.",
    );
  if (
    this.paid !== (this.type === "PAID") ||
    this.reserved !==
      (this.paid && ["PENDING", "APPROVED"].includes(this.status))
  )
    this.invalidate("reserved", "Invalid reservation state.");
});
leaveRequestSchema.index({
  organizationId: 1,
  employeeId: 1,
  status: 1,
  leaveStartDate: 1,
  leaveEndDate: 1,
});
leaveRequestSchema.index({ organizationId: 1, status: 1, createdAt: -1 });
const entrySchema = new Schema(
  {
    leaveTypeCode: code,
    allocated: { ...integer(0, 366), required: true },
    balance: { ...integer(0, 366), required: true },
  },
  { _id: false, strict: "throw" },
);
export const leaveBalanceSchema = schema({
  employeeId: key,
  year: { ...integer(2000, 2200), required: true },
  leaves: { type: [entrySchema], required: true },
  adjustedBy: String,
});
leaveBalanceSchema.pre("validate", function () {
  if (
    new Set(this.leaves.map((e) => e.leaveTypeCode)).size !==
      this.leaves.length ||
    this.leaves.some((e) => e.balance > e.allocated)
  )
    this.invalidate(
      "leaves",
      "Duplicate leave type or balance exceeds allocation.",
    );
});
leaveBalanceSchema.index(
  { organizationId: 1, employeeId: 1, year: 1 },
  { unique: true },
);

leaveRequestSchema.index({ organizationId: 1, status: 1, createdAt: -1, _id: 1 });
leaveRequestSchema.index({ organizationId: 1, departmentId: 1, leaveStartDate: 1, leaveEndDate: 1 });
