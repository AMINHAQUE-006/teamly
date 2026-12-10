"use client";
import Cookies from "js-cookie";
import { AUTH_TOKEN_COOKIE_KEY, FCM_TOKEN_COOKIE_KEY } from "@/utils/constants";

// --- Auth Functions ---
export function getAuthToken() {
  return Cookies.get(AUTH_TOKEN_COOKIE_KEY);
}

export function setAuthToken(token) {
  return Cookies.set(AUTH_TOKEN_COOKIE_KEY, token, {
    secure: true,
  });
}

export function removeAuthToken() {
  return Cookies.remove(AUTH_TOKEN_COOKIE_KEY);
}

// FCM Token
export function getFCMToken() {
  return Cookies.get(FCM_TOKEN_COOKIE_KEY);
}

export function setFCMToken(token) {
  return Cookies.set(FCM_TOKEN_COOKIE_KEY, token, {
    secure: true,
    expires: 30,
  });
}

export function removeFCMToken() {
  return Cookies.remove(FCM_TOKEN_COOKIE_KEY);
}

