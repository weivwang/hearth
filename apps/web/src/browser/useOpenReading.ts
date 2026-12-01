import type { ScopedThreadRef } from "@t3tools/contracts";
import { squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";

import { useClientSettings } from "~/hooks/useSettings";
import { readThreadPreviewState, setActivePreviewTab } from "~/previewStateStore";
import { rightPanelHostRef, useRightPanelStore } from "~/rightPanelStore";
import { previewEnvironment } from "~/state/preview";
import { useAtomCommand } from "~/state/use-atom-command";

import { openUrlInPreview } from "./openFileInPreview";
import { usePreviewAvailable } from "./previewRuntime";
import { isReadingPage, resolveReadingUrl } from "./readingMode";

/** The thread's open tab on the reading site, if any. */
function findReadingTab(threadRef: ScopedThreadRef, readingUrl: string): string | null {
  for (const snapshot of Object.values(readThreadPreviewState(threadRef).sessions)) {
    const status = snapshot.navStatus;
    if (status._tag !== "Idle" && isReadingPage(status.url, readingUrl)) return snapshot.tabId;
  }
  return null;
}

/**
 * Opens the reading site in the thread's right panel, switching to its tab when one is already
 * open. Undefined where the integrated browser is unavailable, which hides the Read button.
 */
export function useOpenReading(threadRef: ScopedThreadRef | null): (() => void) | undefined {
  const openPreview = useAtomCommand(previewEnvironment.open, { reportFailure: false });
  const readingUrl = useClientSettings((settings) => settings.browserReadingUrl);
  const available = usePreviewAvailable(threadRef?.environmentId ?? null);
  if (!threadRef || !available) return undefined;

  return () => {
    const hostRef = rightPanelHostRef(threadRef);
    const existingTabId = findReadingTab(hostRef, readingUrl);
    if (existingTabId !== null) {
      setActivePreviewTab(hostRef, existingTabId);
      useRightPanelStore.getState().openBrowser(hostRef, existingTabId);
      return;
    }
    void openUrlInPreview({ threadRef, url: resolveReadingUrl(readingUrl), openPreview }).then(
      (result) => {
        if (result._tag === "Failure") console.error(squashAtomCommandFailure(result));
      },
    );
  };
}
