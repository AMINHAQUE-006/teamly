import { Schema, model, models } from "mongoose";

// Define the User schema
const userSchema = new Schema(
  {
    _id: {
      type: String, // Use the Firebase UID as the MongoDB _id
      required: true,
    },
    employeeId: {
      type: String,
      required: true,
    },
    reportsTo: {
      //Employee Id of the reporting person
      type: String,
      default: null,
    },
    deviceId: {
      type: String,
      default: null,
    },
    firstName: {
      type: String,
      required: true,
    },
    middleName: {
      type: String,
      default: null,
    },
    lastName: {
      type: String,
      default: null,
    },
    gender: {
      type: String,
      default: null,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      match: [/\S+@\S+\.\S+/, "Please enter a valid email address"],
    },
    phoneNumber: {
      type: String,
      required: true,
      unique: true,
      match: [/^\+?[1-9]\d{1,14}$/, "Please enter a valid phone number"],
    },
    designation: {
      type: String,
      required: true,
    },
    joiningDate: {
      type: Date,
      required: true,
    },
    department: {
      type: String,
      required: true,
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    accessLevel: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Create or retrieve the model
const User = models.User || model("User", userSchema);

export default User;
