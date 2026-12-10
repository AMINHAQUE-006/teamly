"use client";

import { onMessage } from "@/firebase/client";
import { toast } from "sonner";
import { openNewTab } from "@/utils/openWindow";
import { NOTIFICATION_SOUND_MUTED_STORE_KEY } from "@/hooks/data/useNotificationSoundPreference";
import { useGlobalDataStore } from "@/stores/globalDataStore";

const getMuted = () =>
  useGlobalDataStore.getState().getData(NOTIFICATION_SOUND_MUTED_STORE_KEY);

// Notification type config: toast method + optional sound
const notificationTypeConfig = {
  ALERT: { toast: toast.warning, audio: "/audio/notification/alert.mp3" },
  INFO: { toast, audio: "/audio/notification/info.mp3" },
  SUCCESS: { toast: toast.success, audio: "/audio/notification/success.mp3" },
  ERROR: { toast: toast.error, audio: "/audio/notification/error.mp3" },
  WARNING: { toast: toast.warning, audio: "/audio/notification/warning.mp3" },
};

// Queue + state
const notificationQueue = [];
let isProcessing = false;

// Play audio with max timeout and error logging
async function playNotificationSound(src, maxDuration = 1500) {
  try {
    const audio = new Audio(src);

    const timeout = setTimeout(() => {
      audio.pause();
    }, maxDuration);

    audio.onended = () => clearTimeout(timeout);
    audio.onerror = (err) => {
      console.warn("Audio playback failed:", err);
      clearTimeout(timeout);
    };

    await audio.play();
  } catch (err) {
    console.warn("Audio play threw exception:", err);
  }
}

// Sequential notification processor
async function processQueue() {
  if (isProcessing) return;
  isProcessing = true;

  while (notificationQueue.length) {
    const { title, body, type, clickAction } = notificationQueue.shift();
    const { toast: toastFn, audio } = notificationTypeConfig[type] || {
      toast,
      audio: null,
    };

    toastFn(title || "New Notification", {
      description: body || "",
      duration: Infinity,
      ...(clickAction && {
        action: {
          label: "View",
          onClick: () => openNewTab(clickAction, { target: "_blank" }),
        },
      }),
    });

    const muted = getMuted();

    if (audio && !muted) await playNotificationSound(audio);
    await new Promise((res) => setTimeout(res, 1000));
  }

  isProcessing = false;
}

// Foreground message listener
export function initForegroundNotifications() {
  onMessage((payload) => {
    const { title, body } = payload.notification || {};
    const type = payload?.data?.notification_type?.toUpperCase();
    const clickAction = payload?.data?.click_action;

    notificationQueue.push({ title, body, type, clickAction });
    processQueue();
  });
}
