import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { resolveStorage } from "~/lib/storage";

const READING_SIDEBAR_STORAGE_KEY = "hearth:reading-sidebar:v1";
export const READING_SIDEBAR_DEFAULT_WIDTH = 440;
const READING_SIDEBAR_MIN_WIDTH = 320;
/** The chat keeps at least this share of the window beside the reading sidebar. */
const READING_SIDEBAR_MAX_VIEWPORT_SHARE = 0.6;

export function clampReadingSidebarWidth(width: number, viewportWidth: number): number {
  const maxWidth = Math.max(
    READING_SIDEBAR_MIN_WIDTH,
    Math.floor(viewportWidth * READING_SIDEBAR_MAX_VIEWPORT_SHARE),
  );
  return Math.min(maxWidth, Math.max(READING_SIDEBAR_MIN_WIDTH, Math.round(width)));
}

interface ReadingSidebarState {
  readonly open: boolean;
  readonly width: number;
  readonly toggle: () => void;
  readonly close: () => void;
  readonly setWidth: (width: number) => void;
}

/** One reading sidebar for the whole window: it stays put while threads change beside it. */
export const useReadingSidebarStore = create<ReadingSidebarState>()(
  persist(
    (set) => ({
      open: false,
      width: READING_SIDEBAR_DEFAULT_WIDTH,
      toggle: () => set((state) => ({ open: !state.open })),
      close: () => set({ open: false }),
      setWidth: (width) => set({ width }),
    }),
    {
      name: READING_SIDEBAR_STORAGE_KEY,
      storage: createJSONStorage(() =>
        resolveStorage(typeof window !== "undefined" ? window.localStorage : undefined),
      ),
      partialize: ({ open, width }) => ({ open, width }),
    },
  ),
);
