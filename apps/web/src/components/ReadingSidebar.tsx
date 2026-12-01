import type { EnvironmentId } from "@t3tools/contracts";
import { useGT } from "gt-react";
import { ArrowLeftIcon, ArrowRightIcon, RotateCwIcon, XIcon } from "lucide-react";
import { type CSSProperties, type PointerEvent, useRef, useState } from "react";

import { usePreviewWebviewConfig } from "~/browser/previewWebviewConfigState";
import {
  READING_SIDEBAR_DEFAULT_WIDTH,
  clampReadingSidebarWidth,
  useReadingSidebarStore,
} from "~/browser/readingSidebarStore";
import { resolveReadingUrl } from "~/browser/readingSite";
import { isElectron } from "~/env";
import { useClientSettings } from "~/hooks/useSettings";
import { cn } from "~/lib/utils";
import { usePrimaryEnvironmentId } from "~/state/environments";

import { Button } from "./ui/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "./ui/tooltip";

interface ReadingWebview extends HTMLElement {
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
}

/** The thread header's Reading toggle; undefined where no in-app browser can host the sidebar. */
export function useReadingToggle():
  | { readonly readingOpen: boolean; readonly onToggleReading: () => void }
  | undefined {
  const readingOpen = useReadingSidebarStore((state) => state.open);
  const toggle = useReadingSidebarStore((state) => state.toggle);
  const environmentId = usePrimaryEnvironmentId();
  if (!isElectron || environmentId === null) return undefined;
  return { readingOpen, onToggleReading: toggle };
}

/**
 * The inset the window's top-right controls keep so the reading sidebar never sits under them.
 * Set on the shell so every fixed control inside it moves over together.
 */
export function useReadingSidebarInsetStyle(): CSSProperties {
  const open = useReadingSidebarStore((state) => state.open);
  const width = useReadingSidebarStore((state) => state.width);
  const viewportWidth = typeof window === "undefined" ? width : window.innerWidth;
  const inset = isElectron && open ? clampReadingSidebarWidth(width, viewportWidth) : 0;
  if (inset === 0) return {};
  return {
    "--workspace-controls-right": `calc(var(--workspace-controls-right-base) + ${inset}px)`,
  } as CSSProperties;
}

/**
 * One reading site beside every thread. It lives in the shell, outside the thread views, so
 * switching threads never reloads it, and closing it only hides it so the page keeps its place.
 */
export function ReadingSidebar() {
  const open = useReadingSidebarStore((state) => state.open);
  const environmentId = usePrimaryEnvironmentId();
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);
  if (!isElectron || environmentId === null || !opened) return null;
  return <ReadingSidebarPanel environmentId={environmentId} open={open} />;
}

function ReadingSidebarPanel(props: {
  readonly environmentId: EnvironmentId;
  readonly open: boolean;
}) {
  const { environmentId, open } = props;
  const gt = useGT();
  const width = useReadingSidebarStore((state) => state.width);
  const setWidth = useReadingSidebarStore((state) => state.setWidth);
  const close = useReadingSidebarStore((state) => state.close);
  const config = usePreviewWebviewConfig(environmentId);
  const readingUrl = resolveReadingUrl(useClientSettings((settings) => settings.browserReadingUrl));
  const webviewRef = useRef<ReadingWebview | null>(null);
  const [resizing, setResizing] = useState(false);
  const shownWidth = clampReadingSidebarWidth(width, window.innerWidth);

  const startResize = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = shownWidth;
    setResizing(true);
    const onMove = (move: globalThis.PointerEvent) =>
      setWidth(clampReadingSidebarWidth(startWidth + startX - move.clientX, window.innerWidth));
    const onUp = () => {
      setResizing(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const navigate = (action: "goBack" | "goForward" | "reload") => {
    webviewRef.current?.[action]();
  };
  const navigation = [
    { action: "goBack", label: gt("Go back"), icon: ArrowLeftIcon },
    { action: "goForward", label: gt("Go forward"), icon: ArrowRightIcon },
    { action: "reload", label: gt("Reload"), icon: RotateCwIcon },
  ] as const;

  return (
    <aside
      aria-label={gt("Reading")}
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "relative flex h-dvh shrink-0 flex-col overflow-hidden border-l border-border bg-background",
        !open && "border-l-0",
      )}
      style={{ width: open ? shownWidth : 0 }}
    >
      <div
        className="absolute inset-y-0 left-0 z-10 w-1.5 cursor-col-resize"
        onPointerDown={startResize}
        onDoubleClick={() => setWidth(READING_SIDEBAR_DEFAULT_WIDTH)}
      />
      <div className="drag-region flex h-[var(--workspace-topbar-height)] shrink-0 items-center gap-0.5 px-2">
        {navigation.map(({ action, label, icon: Icon }) => (
          <Tooltip key={label}>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={label}
                  onClick={() => navigate(action)}
                >
                  <Icon className="size-4" />
                </Button>
              }
            />
            <TooltipPopup side="bottom">{label}</TooltipPopup>
          </Tooltip>
        ))}
        <div className="flex-1" />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button variant="ghost" size="icon-sm" aria-label={gt("Close")} onClick={close}>
                <XIcon className="size-4" />
              </Button>
            }
          />
          <TooltipPopup side="bottom">{gt("Close")}</TooltipPopup>
        </Tooltip>
      </div>
      <div className={cn("relative min-h-0 flex-1", resizing && "pointer-events-none")}>
        {config ? (
          <webview
            ref={(node) => {
              webviewRef.current = node as ReadingWebview | null;
            }}
            // Electron needs allowpopups at attachment. React drops boolean values for unknown attributes.
            {...({ allowpopups: "true" } as unknown as { readonly allowpopups?: boolean })}
            src={readingUrl}
            partition={config.partition}
            webpreferences={config.webPreferences}
            className="absolute inset-0 size-full"
          />
        ) : null}
      </div>
    </aside>
  );
}
