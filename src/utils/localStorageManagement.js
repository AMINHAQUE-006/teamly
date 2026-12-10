// utils/localStorageManagement.js
"use client";
const USER_PREFERENCE_STORAGE_KEY = "user_preferences";

export function getUserPreferences() {
  try {
    const raw = localStorage.getItem(USER_PREFERENCE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function setUserPreferences(newPrefs = {}) {
  const current = getUserPreferences();
  const merged = { ...current, ...newPrefs };
  localStorage.setItem(USER_PREFERENCE_STORAGE_KEY, JSON.stringify(merged));
}

export function getNotificationPrefs() {
  return getUserPreferences().notification || {};
}

export function setNotificationPrefs(partial) {
  const current = getNotificationPrefs();
  setUserPreferences({ notification: { ...current, ...partial } });
}

export function removeUserPreferences(key) {
  if (!key) {
    localStorage.removeItem(USER_PREFERENCE_STORAGE_KEY); // Clear all
    return;
  }

  const current = getUserPreferences();
  if (current.hasOwnProperty(key)) {
    delete current[key];
    localStorage.setItem(USER_PREFERENCE_STORAGE_KEY, JSON.stringify(current));
  }
}
