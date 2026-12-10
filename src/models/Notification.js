import { Schema, model, models } from "mongoose";

const notificationSchema = new Schema(
  {
    employeeId: {
      type: String,
      required: true,
      ref: "User",
    },
    fcmTokenId: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "FCMToken",
    },
    metadata: {
      type: String,
      maxlength: 2000,
      required: true,
    },
    topic: {
      type: String,
      maxlength: 200,
      required: true,
    },
    title: {
      type: String,
      maxlength: 400,
      default: null,
    },
    message: {
      type: String,
      maxlength: 2000,
      required: true,
    },
    clickActionPath: {
      type: String,
      maxlength: 600,
      default: null,
    },
    iconPath: {
      type: String,
      maxlength: 1000,
      default: "/icon.png",
    },
    triggerAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    dispatchedAt: {
      type: Date,
      default: null,
    },
    statusCode: {
      type: String,
      required: true,
      enum: ["PENDING", "SENDING", "SENT", "FAILED", "RETRYING", "EXPIRED"],
      default: "PENDING",
    },
    response: {
      type: String,
      maxlength: 4000,
      default: null,
    },
    retryCount: {
      type: Number,
      required: true,
      default: 0,
    },
    lastRetryAt: {
      type: Date,
      default: null,
    },
    maxRetryCount: {
      type: Number,
      required: true,
      default: 5,
    },
    retryAfter: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // Includes createdAt and updatedAt
  }
);

const Notification =
  models.Notification || model("Notification", notificationSchema);
export default Notification;
