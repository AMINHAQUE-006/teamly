"use client";
import { useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { auth } from "@/firebase/client";
export function useIntelligence() {
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  const mutation = useMutation({
    gcTime: 0,
    retry: false,
    mutationFn: async (input) => {
      if (!auth?.currentUser)
        throw new Error("Sign in again to use Intelligence.");
      const abort = new AbortController();
      controller.current = abort;
      const token = await auth.currentUser.getIdToken();
      try {
        const response = await fetch("/api/ai/query", {
          method: "POST",
          cache: "no-store",
          credentials: "omit",
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(30000)]),
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(input),
        });
        const payload = await response.json();
        if (!response.ok || !payload.success) {
          const error = new Error(
            payload.error?.message ||
              "Intelligence is unavailable. Please try again.",
          );
          error.code = payload.error?.code;
          throw error;
        }
        return payload.data;
      } catch (error) {
        if (abort.signal.aborted)
          throw Object.assign(new Error("Request cancelled."), {
            code: "AI_CANCELLED",
          });
        if (error.name === "TimeoutError")
          throw new Error("The request timed out. Please try again.");
        if (error instanceof TypeError)
          throw new Error(
            "Could not reach Intelligence. Check your connection and try again.",
          );
        throw error;
      } finally {
        if (controller.current === abort) controller.current = null;
      }
    },
  });
  return { ...mutation, cancel: () => controller.current?.abort() };
}
