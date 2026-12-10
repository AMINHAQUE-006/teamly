import { getAuthToken } from "@/utils/clientCookieManagement";

export const upsertFCMToken = async (payload) => {
  // const { fcmToken } = payload;
  try {
    const authToken = getAuthToken();
    const response = await fetch("/api/v0/fcm/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to upsert FCM token");
    }

    return result;
  } catch (error) {
    throw error;
  }
};
