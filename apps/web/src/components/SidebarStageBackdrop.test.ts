import { describe, expect, it } from "vite-plus/test";

import {
  resolveChannelStageVariant,
  resolveSidebarStageBackdropVariant,
} from "./SidebarStageBackdrop";

describe("resolveSidebarStageBackdropVariant", () => {
  it("shows the blueprint art on Latest by default", () => {
    expect(resolveChannelStageVariant("Latest")).toBeNull();
    expect(resolveSidebarStageBackdropVariant("Latest")).toBe("dev");
  });

  it("keeps each channel's own art and honours explicit choices", () => {
    expect(resolveSidebarStageBackdropVariant("Nightly")).toBe("nightly");
    expect(resolveSidebarStageBackdropVariant("Latest", "nightly-artwork")).toBe("nightly");
    expect(resolveSidebarStageBackdropVariant("Latest", "none")).toBeNull();
    expect(resolveSidebarStageBackdropVariant("Dev", "pill")).toBeNull();
  });
});
