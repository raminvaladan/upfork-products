import { describe, expect, it } from "vitest";
import { presets, type TokenSet } from "@/config/theme-presets";
import { contrast } from "@/lib/color";

type Pair = [fg: keyof TokenSet, bg: keyof TokenSet, min: number];

/** Every text/background pair the UI uses. 4.5 for text, 3 for large text and UI graphics. */
const pairs: Pair[] = [
  ["foreground", "background", 4.5],
  ["foreground", "card", 4.5],
  ["foreground", "popover", 4.5],
  ["foreground", "muted", 4.5],
  ["mutedForeground", "background", 4.5],
  ["mutedForeground", "card", 4.5],
  ["primaryForeground", "primary", 4.5],
  ["primaryInk", "background", 4.5],
  ["primaryInk", "card", 4.5],
  ["secondaryForeground", "secondary", 4.5],
  ["accentForeground", "accent", 4.5],
  ["destructiveForeground", "destructive", 4.5],
  ["destructiveInk", "card", 4.5],
  ["successForeground", "success", 4.5],
  ["successInk", "card", 4.5],
  ["warningInk", "card", 4.5],
  ["infoForeground", "info", 4.5],
  ["infoInk", "card", 4.5],
  ["plumForeground", "plum", 4.5],
  ["plumInk", "card", 4.5],
  ["turquoiseInk", "card", 4.5],
  ["sidebarForeground", "sidebar", 4.5],
  ["sidebarForeground", "sidebarAccent", 4.5],
  ["sidebarMuted", "sidebar", 4.5],
  ["sidebarPrimary", "sidebar", 3],
  ["sidebarPrimary", "sidebarAccent", 3],
  ["primaryInk", "background", 3],
];

describe.each(presets.flatMap((p) => (p.darkOnly ? [[p.id, "dark", p.dark]] : [[p.id, "light", p.light], [p.id, "dark", p.dark]])) as [string, string, TokenSet][])(
  "%s (%s)",
  (_id, _mode, t) => {
    it.each(pairs)("%s on %s ≥ %s", (fg, bg, min) => {
      expect(contrast(t[fg] as string, t[bg] as string)).toBeGreaterThanOrEqual(min);
    });
    it("status chips ≥ 4.5", () => {
      for (const [tone, { bg, fg }] of Object.entries(t.chips)) {
        expect(contrast(fg, bg), tone).toBeGreaterThanOrEqual(4.5);
      }
    });
    it("chart colours ≥ 3 against the card", () => {
      for (const c of t.charts) expect(contrast(c, t.card), c).toBeGreaterThanOrEqual(3);
    });
  },
);
