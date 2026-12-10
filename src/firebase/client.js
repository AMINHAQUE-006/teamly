"use client";
import { getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import {
  getMessaging,
  getToken as _getToken,
  isSupported as _isFCMSupported,
  onMessage as _onMessage,
} from "firebase/messaging";

// Firebase configuration (shared)
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase App (auth + messaging)
const currentApps = getApps();
let app;
let auth;
let messaging;

if (currentApps.length === 0) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);

  // Emulator setup for Auth
  if (
    process.env.NEXT_PUBLIC_APP_ENV === "emulator" &&
    process.env.NEXT_PUBLIC_EMULATOR_AUTH_PATH
  ) {
    connectAuthEmulator(
      auth,
      `http://${process.env.NEXT_PUBLIC_EMULATOR_AUTH_PATH}`
    );
  }
} else {
  app = currentApps[0];
  auth = getAuth(app);

  // Emulator setup for Auth
  if (
    process.env.NEXT_PUBLIC_APP_ENV === "emulator" &&
    process.env.NEXT_PUBLIC_EMULATOR_AUTH_PATH
  ) {
    connectAuthEmulator(
      auth,
      `http://${process.env.NEXT_PUBLIC_EMULATOR_AUTH_PATH}`
    );
  }
}

/**
 * Initializes Firebase Messaging if supported and not already initialized.
 */
function initializeFirebaseMessaging() {
  if (typeof window === "undefined") return null; // Only run in browser

  if (!messaging) {
    try {
      messaging = getMessaging(app);
    } catch (err) {
      console.error("Error initializing messaging:", err);
      return null;
    }
  }

  return messaging;
}

/**
 * Wrapper for Firebase Messaging's getToken
 */
async function getToken(options) {
  const messaging = initializeFirebaseMessaging();
  return messaging ? _getToken(messaging, options) : null;
}

/**
 * Wrapper for Firebase Messaging's onMessage
 */
function onMessage(callback) {
  const messaging = initializeFirebaseMessaging();
  return messaging ? _onMessage(messaging, callback) : null;
}

/**
 * Check whether push notifications are supported
 */
async function isFCMSupported() {
  return typeof window !== "undefined" ? await _isFCMSupported() : false;
}

// Export initialized Firebase services
export { auth, getToken, onMessage, isFCMSupported };
