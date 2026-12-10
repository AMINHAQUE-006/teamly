  import { messaging } from "@/firebase/server";

  /**
   * Sends a push notification to a user's FCM token
   * @param {object} param0
   * @param {string} param0.token - FCM Token
   * @param {string} param0.title - Notification title
   * @param {string} param0.body - Notification body
   * @param {object} [param0.data] - Custom data (e.g., clickAction, type, etc.)
   * @param {string} [param0.icon] - Icon URL (optional)
   */
  export async function sendNotification({
    token,
    title,
    body,
    data = {},
    icon = "/icon.png",
  }) {
    if (!token) return;
    if (!title && !body) return;

    try {
      const message = {
        token,
        notification: {
          title,
          body,
        },
        data: {
          ...data,
        },
        android: {
          notification: {
            icon,
          },
        },
        webpush: {
          fcmOptions: {
            link: data.click_action,
          },
          notification: {
            icon,
          },
        },
      };

      return await messaging.send(message);
    } catch (error) {
      throw error;
    }
  }
