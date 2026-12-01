import { DEFAULT_BROWSER_READING_URL } from "@t3tools/contracts";

/** WeChat Read draws its reader for a light and a dark theme; only the light one reads as ink. */
const WEREAD_HOST = "weread.qq.com";

const PAPER = "#e8e5da";

/**
 * Every reading page is shown through two fixed layers: one drains the color from whatever is
 * behind it, the next multiplies paper over it, so white becomes paper and black stays ink. The
 * layers sit outside the page's own filters, so this works for DOM text, canvas text and images
 * alike without knowing how the site builds them.
 */
const EINK_BASE_CSS = `
:root { color-scheme: light !important; }
*, *::before, *::after {
  transition: none !important;
  animation: none !important;
  scroll-behavior: auto !important;
}
html::before, html::after {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
}
html::before { backdrop-filter: grayscale(1) contrast(1.08); z-index: 2147483645; }
html::after { background: ${PAPER}; mix-blend-mode: multiply; z-index: 2147483646; }
`;

/**
 * WeChat Read's reader: its page grounds are white so the paper layer lands on them exactly, and
 * the top bar and side controls stay hidden until hovered.
 */
const WEREAD_CSS = `${EINK_BASE_CSS}
html, body, .app_content, .wr_horizontalReader, .readerChapterContent_container,
.readerChapterContent, .wr_page_reader {
  background: #fff !important;
}
.readerChapterContent, .readerTopBar, .readerControls_item { box-shadow: none !important; }
.readerTopBar, .readerControls { opacity: 0 !important; }
.readerTopBar:hover, .readerControls:hover { opacity: 1 !important; }
`;

/**
 * Flashes the page dark then paper on each page turn, the way an e-ink panel refreshes.
 * Idempotent: a page that already has the listener keeps it.
 */
const EINK_PAGE_TURN_SCRIPT = `(() => {
  if (window.__hearthEinkFlash) return;
  window.__hearthEinkFlash = true;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const flash = document.createElement("div");
  flash.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none;display:none";
  document.documentElement.appendChild(flash);
  const refresh = () => {
    flash.style.background = "#1b1b1b";
    flash.style.display = "block";
    setTimeout(() => { flash.style.background = "${PAPER}"; }, 50);
    setTimeout(() => { flash.style.display = "none"; }, 110);
  };
  const TURN_KEYS = new Set(["ArrowLeft", "ArrowRight", "PageUp", "PageDown"]);
  addEventListener("keydown", (event) => { if (TURN_KEYS.has(event.key)) refresh(); }, true);
  addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(".renderTarget_pager_button")) refresh();
  }, true);
})();`;

/** Keeps WeChat Read on its light theme, whose dark-on-white text the paper layer turns to ink. */
const WEREAD_LIGHT_THEME_SCRIPT = `(() => {
  const body = document.body;
  if (!body || body.__hearthLightTheme) return;
  body.__hearthLightTheme = true;
  const keepLight = () => { if (!body.classList.contains("wr_whiteTheme")) body.classList.add("wr_whiteTheme"); };
  keepLight();
  new MutationObserver(keepLight).observe(body, { attributes: true, attributeFilter: ["class"] });
})();`;

/** What a reading page gets: a stylesheet and a script to run once its document is ready. */
export interface ReadingMode {
  readonly css: string;
  readonly script: string;
}

const WEREAD_MODE: ReadingMode = {
  css: WEREAD_CSS,
  script: `${EINK_PAGE_TURN_SCRIPT}\n${WEREAD_LIGHT_THEME_SCRIPT}`,
};

const GENERIC_MODE: ReadingMode = { css: EINK_BASE_CSS, script: EINK_PAGE_TURN_SCRIPT };

const hostOf = (url: string): string | null => {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "http:" || protocol === "https:" ? hostname : null;
  } catch {
    return null;
  }
};

/** The reading URL to open; an unusable saved value falls back to WeChat Read. */
export function resolveReadingUrl(saved: string): string {
  const trimmed = saved.trim();
  return hostOf(trimmed) === null ? DEFAULT_BROWSER_READING_URL : trimmed;
}

/** Whether a page belongs to the reading site, so the Reading button can reuse its tab. */
export function isReadingPage(pageUrl: string, readingUrl: string): boolean {
  const pageHost = hostOf(pageUrl);
  return pageHost !== null && pageHost === hostOf(resolveReadingUrl(readingUrl));
}

/** How to show a page as e-ink, or null when the page is not on the reading site. */
export function readingModeFor(pageUrl: string, readingUrl: string): ReadingMode | null {
  if (!isReadingPage(pageUrl, readingUrl)) return null;
  return hostOf(pageUrl) === WEREAD_HOST ? WEREAD_MODE : GENERIC_MODE;
}
