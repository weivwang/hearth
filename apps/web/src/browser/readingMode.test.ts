import { DEFAULT_BROWSER_READING_URL } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { isReadingPage, readingModeFor, resolveReadingUrl } from "./readingMode";

describe("resolveReadingUrl", () => {
  it("keeps a saved http or https URL", () => {
    expect(resolveReadingUrl(" https://example.com/books ")).toBe("https://example.com/books");
  });

  it("falls back to WeChat Read for an empty or unusable value", () => {
    expect(resolveReadingUrl("")).toBe(DEFAULT_BROWSER_READING_URL);
    expect(resolveReadingUrl("weread")).toBe(DEFAULT_BROWSER_READING_URL);
    expect(resolveReadingUrl("file:///etc/hosts")).toBe(DEFAULT_BROWSER_READING_URL);
  });
});

describe("isReadingPage", () => {
  it("matches any page on the reading site's host", () => {
    expect(isReadingPage("https://weread.qq.com/web/reader/abc", DEFAULT_BROWSER_READING_URL)).toBe(
      true,
    );
  });

  it("does not match another host or a subdomain", () => {
    expect(isReadingPage("https://github.com/", DEFAULT_BROWSER_READING_URL)).toBe(false);
    expect(isReadingPage("https://m.weread.qq.com/", DEFAULT_BROWSER_READING_URL)).toBe(false);
  });
});

describe("readingModeFor", () => {
  it("keeps WeChat Read on its light theme under the paper layers", () => {
    const mode = readingModeFor(
      "https://weread.qq.com/web/reader/abc",
      DEFAULT_BROWSER_READING_URL,
    );
    expect(mode?.css).toContain("mix-blend-mode: multiply");
    expect(mode?.css).toContain(".readerTopBar");
    expect(mode?.script).toContain("wr_whiteTheme");
  });

  it("gives another reading site the paper layers alone", () => {
    const mode = readingModeFor("https://example.com/book/1", "https://example.com/");
    expect(mode?.css).toContain("backdrop-filter: grayscale(1)");
    expect(mode?.css).not.toContain(".readerTopBar");
    expect(mode?.script).not.toContain("wr_whiteTheme");
  });

  it("leaves pages outside the reading site alone", () => {
    expect(readingModeFor("http://localhost:5173/", DEFAULT_BROWSER_READING_URL)).toBeNull();
  });
});
