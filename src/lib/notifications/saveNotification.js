import Notification from "@/models/Notification";

export async function saveNotification({
  employeeId,
  fcmTokenId,
  metadata,
  topic = "GENERAL",
  title,
  message,
  statusCode,
  responseStr,
}) {
  try {
    await Notification.create({
      employeeId,
      fcmTokenId,
      metadata,
      topic,
      title,
      message,
      statusCode,
      response: responseStr,
      triggerAt: new Date(),
    });
  } catch (error) {
    console.error("Failed to log notification:", error);
    throw error; // -- FOR TESTING ONLY
  }
}
