import { Schema, model, models } from "mongoose";

const leaveTypeSchema = new Schema(
  {
    name: { type: String, required: true },
    code: { type: String, required: true },
    yearlyQuota: { type: Number, required: true },
    isCarryForward: { type: Boolean, default: false },
    isProRata: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const LeaveType = models.LeaveType || model("LeaveType", leaveTypeSchema);

export default LeaveType;
