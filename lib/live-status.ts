import { create } from "zustand";

/** Whether the live event stream is connected; polling slows down while it is. */
export const useLiveStatus = create<{
  connected: boolean;
  setConnected: (connected: boolean) => void;
}>((set) => ({
  connected: false,
  setConnected: (connected) => set({ connected }),
}));

/** 30 seconds while the stream is down; a slow safety net (3 minutes) while it's up. */
export const useLivePollInterval = () =>
  useLiveStatus((s) => (s.connected ? 180_000 : 30_000));
