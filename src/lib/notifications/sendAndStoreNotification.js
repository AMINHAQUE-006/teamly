import FCMToken from "@/models/FCMToken";
import { sendNotification } from "@/lib/notifications/sendNotification";
import { saveNotification } from "@/lib/notifications/saveNotification";

/**
 * Saves the notification log in DB
 */

/**
 * Sends an FCM notification and logs it in DB
 */
export async function sendAndStoreNotification({
  employeeId,
  fcmTokenDoc,
  title,
  message,
  metadata,
  topic,
}) {
  const token = fcmTokenDoc.fcmToken;

  const payload = {
    token,
    title,
    body: message,
    data: {},
    icon: "/icon.png",
  };

  let statusCode = "SENT";
  let responseStr = "";

  try {
    const response = await sendNotification(payload);
    responseStr = JSON.stringify(response)?.slice(0, 4000);
  } catch (error) {
    const errorCode = error?.errorInfo?.code || "UNKNOWN";
    console.error("FCM send error:", error);

    statusCode = "FAILED";
    responseStr = JSON.stringify(error?.errorInfo || error)?.slice(0, 4000);

    if (errorCode === "messaging/registration-token-not-registered") {
      try {
        await FCMToken.findByIdAndUpdate(fcmTokenDoc._id, {
          statusCode: "UNREGISTERED",
          remarks: `FCM: ${responseStr.slice(0, 500)}`,
        });
      } catch (error) {
        console.error("Failed to mark FCM token as expired:", error);
        throw error; // -- FOR TESTING ONLY
      }
    }
  }

  await saveNotification({
    employeeId,
    fcmTokenId: fcmTokenDoc._id,
    metadata,
    topic,
    title,
    message,
    statusCode,
    responseStr,
  });
}
