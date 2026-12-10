import mongoose from "mongoose";
import dns from "node:dns";

const connectToDatabase = async (tenantId) => {
  dns.setServers(["8.8.8.8"]);
  if (mongoose.connection.readyState >= 1) {
    return;
  }

  try {
    await mongoose.connect(
      process.env[`MONGODB_URI_${tenantId?.toUpperCase()}`],
      // {
      // useNewUrlParser: true,
      // useUnifiedTopology: true,
      // }
    );
  } catch (error) {
    console.error("Error connecting to MongoDB", error);
    throw new Error("Database connection failed");
  }
};

export default connectToDatabase;
