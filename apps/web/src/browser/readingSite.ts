import { DEFAULT_BROWSER_READING_URL } from "@t3tools/contracts";

const isWebUrl = (url: string): boolean => {
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

/** The reading URL to open; an unusable saved value falls back to WeChat Read. */
export function resolveReadingUrl(saved: string): string {
  const trimmed = saved.trim();
  return isWebUrl(trimmed) ? trimmed : DEFAULT_BROWSER_READING_URL;
}
