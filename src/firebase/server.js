import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getMessaging } from "firebase-admin/messaging";

let auth;
let messaging;

const currentApps = getApps();
if (currentApps.length === 0) {
  if (process.env.NEXT_PUBLIC_APP_ENV === "emulator") {
    process.env["FIREBASE_AUTH_EMULATOR_HOST"] =
      process.env.NEXT_PUBLIC_EMULATOR_AUTH_PATH;
  }

  const app = initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    }),
  });

  auth = getAuth(app);
  messaging = getMessaging(app);
} else {
  const app = currentApps[0];
  auth = getAuth(app);
  messaging = getMessaging(app);
}

export { auth, messaging };
