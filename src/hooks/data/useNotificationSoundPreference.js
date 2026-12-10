import { useEffect } from "react";
import { useGlobalDataStore } from "@/stores/globalDataStore";

export const NOTIFICATION_SOUND_MUTED_STORE_KEY =
  "preferences/notification/sound/muted";

const STORE_KEY = NOTIFICATION_SOUND_MUTED_STORE_KEY;

/**
 * Hook to manage global notification sound preference (mute/unmute).
 * Starts muted on every mount and auto-unmutes on first interaction.
 */
export function useNotificationSoundPreference() {
  const muted = useGlobalDataStore((state) => state.getData(STORE_KEY));
  const setData = useGlobalDataStore((state) => state.setData);

  // Always reset to muted=true on mount (first load or page switch)
  useEffect(() => {
    setData(STORE_KEY, true);
  }, [setData]);

  // Auto-unmute on first interaction (click/keyboard)
  useEffect(() => {
    const handleInteraction = () => {
      setData(STORE_KEY, false); // user has interacted
      window.removeEventListener("click", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
    };

    window.addEventListener("click", handleInteraction);
    window.addEventListener("keydown", handleInteraction);

    return () => {
      window.removeEventListener("click", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
    };
  }, [setData]);

  const isLoading = muted === undefined;

  const setMuted = (value) => setData(STORE_KEY, value);
  const toggleMuted = () => setData(STORE_KEY, !muted);

  return {
    muted: !!muted,
    setMuted,
    toggleMuted,
    isLoading,
  };
}
