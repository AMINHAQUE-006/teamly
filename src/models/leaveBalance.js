import { Schema, model, models } from "mongoose";

const LeaveSchema = new Schema(
  {
    leaveTypeCode: {
      type: String,
      required: true,
      trim: true,
    },

    allocated: {
      type: Number,
      default: 0,
      min: 0,
    },

    balance: {
      type: Number,
      default: 0,
      min: 0,
    },

  },
  { _id: false }
);

const LeaveBalanceSchema = new Schema(
  {
    employeeId: {
      type: String,
      ref: "User",
      required: true,
      index: true,
    },

    year: {
      type: Number,
      required: true,
      index: true,
    },

    leaves: {
      type: [LeaveSchema],
      default: [],
    },
  },
  { timestamps: true }
);

LeaveBalanceSchema.index({ employeeId: 1, year: 1 }, { unique: true });

export default models.LeaveBalance ||
  model("LeaveBalance", LeaveBalanceSchema);
