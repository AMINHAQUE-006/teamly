import { Schema, model, models } from "mongoose";

const fcmTokenSchema = new Schema(
  {
    employeeId: {
      type: String,
      required: true,
      ref: "User", // Reference to User's _id (Firebase UID)
    },
    fcmToken: {
      type: String,
      required: true,
      maxlength: 1024,
    },
    statusCode: {
      type: String,
      required: true,
      enum: ["ACTIVE", "EXPIRED", "UNREGISTERED", "FAILED", "UNKNOWN"],
      default: "ACTIVE",
    },
    remarks: {
      type: String,
      maxlength: 500,
      default: null,
    },
  },
  {
    timestamps: true, // Includes createdAt and updatedAt
  }
);

const FCMToken = models.FCMToken || model("FCMToken", fcmTokenSchema);
export default FCMToken;
