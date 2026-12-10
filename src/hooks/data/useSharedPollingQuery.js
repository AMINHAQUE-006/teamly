"use client";
import { useEffect, useRef } from "react";
import { useGlobalDataStore } from "@/stores/globalDataStore";

export const useSharedPollingQuery = ({
  queryKey,
  queryFn,
  interval = 2500,
}) => {
  const { setData, setLoading, setPolling, getPolling, setLastSuccessTime } =
    useGlobalDataStore();

  const lastPolledAt = useRef(0);
  const timerRef = useRef(null);

  const poll = async () => {
    const now = Date.now();

    if (getPolling(queryKey)) return;
    if (now - lastPolledAt.current < interval) return;

    try {
      setPolling(queryKey, true);
      lastPolledAt.current = now;
      setLoading(queryKey, true);

      const result = await queryFn();
      setData(queryKey, result ?? []);
      setLastSuccessTime(queryKey, new Date());
    } catch (error) {
      console.error(`[Polling Error] ${queryKey}:`, error);
    } finally {
      setLoading(queryKey, false);
      setPolling(queryKey, false);
    }
  };

  useEffect(() => {
    poll();
    timerRef.current = setInterval(poll, interval);

    return () => clearInterval(timerRef.current);
  }, [queryKey, interval]);
};
