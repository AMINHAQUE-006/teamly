// utils/requestFCMToken.js
"use client";
import { getToken } from "@/firebase/client";

export const requestFCMToken = async () => {
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_FCM_VAPID_KEY;
  try {
    if (!vapidKey)
      throw new Error(
        "NEXT_PUBLIC_FIREBASE_FCM_VAPID_KEY empty or undefined in environment file (.env)"
      );

    return await getToken({
      vapidKey, // Get this from Firebase Console > Project Settings > Cloud Messaging
    });
  } catch (err) {
    console.error("An error occurred while retrieving token. ", err);
  }
};
