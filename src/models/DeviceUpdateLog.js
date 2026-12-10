import { Schema, model, models } from "mongoose";

// Define the DeviceUpdateLog schema
const deviceUpdateLogSchema = new Schema(
  {
    employeeId: {
      type: String, // Firebase UID or User ID
      required: true,
      ref: "User", // Reference to User model
    },
    deviceId: {
      type: String, // The device ID
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
  }
);

// Create or retrieve the model
const DeviceUpdateLog =
  models.DeviceUpdateLog || model("DeviceUpdateLog", deviceUpdateLogSchema);

export default DeviceUpdateLog;
