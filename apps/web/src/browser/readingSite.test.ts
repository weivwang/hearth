import { DEFAULT_BROWSER_READING_URL } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import { resolveReadingUrl } from "./readingSite";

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
