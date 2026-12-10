import { create } from "zustand";

export const useGlobalDataStore = create((set, get) => ({
  dataCache: {},
  loadingStatus: {},
  pollingState: {},
  lastSuccessTime: {},

  setData: (key, data) =>
    set((state) => ({
      dataCache: { ...state.dataCache, [key]: data },
      loadingStatus: { ...state.loadingStatus, [key]: false },
    })),

  setLoading: (key, isLoading) =>
    set((state) => ({
      loadingStatus: { ...state.loadingStatus, [key]: isLoading },
    })),

  setPolling: (key, status) =>
    set((state) => ({
      pollingState: { ...state.pollingState, [key]: status },
    })),

  setLastSuccessTime: (key, timestamp) =>
    set((state) => ({
      lastSuccessTime: { ...state.lastSuccessTime, [key]: timestamp },
    })),

  getPolling: (key) => get().pollingState[key] || false,
  getData: (key) => get().dataCache[key],
  isLoading: (key) => get().loadingStatus[key] || false,
  getLastSuccessTime: (key) => get().lastSuccessTime[key] || null, 
}));
