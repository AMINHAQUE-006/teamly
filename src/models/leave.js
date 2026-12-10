import { Schema, model, models } from "mongoose";

const leave = new Schema(
  {
    employeeId: {
      type: String,
      required: true,
      index: true,
    },

    leaveTypeCode: {
      type: String,
      required: true,
    },

    reason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    leaveStartDate: {
      type: Date,
      required: true,
    },

    leaveEndDate: {
      type: Date,
      required: true,
    },

    type: {
      type: String,
      enum: ["PAID", "UNPAID"],
      required: true,
      default: "PAID",
    },

    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },

    author: {
      type: String,
      required: true,
    },

    approvedBy: {
      type: String,
      default: null,
    },

    approvedOn: {
      type: Date,
      default: null,
    },

    rejectedBy: {
      type: String,
      default: null,
    },

    rejectedOn: {
      type: Date,
      default: null,
    },

    remarks: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

const Leave = models.Leave || model("Leave", leave);

export default Leave;
