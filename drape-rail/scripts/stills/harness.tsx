// A plain page that renders one still of the store and says when its pictures are decoded. Review only.
import { createRoot } from "react-dom/client";
import InAPage from "../../registry/demos/in-a-page";
import SmallRail from "../../registry/demos/small-rail";
import Store from "../../registry/demos/default";
import type { HanglineStill } from "../../registry/hangline/types";

const q = new URLSearchParams(location.search);
const theme = q.get("theme") === "dark" ? "dark" : "light";
const state = q.get("state") ?? "rest";
const index = Number(q.get("index") ?? 0);
// a look by query, or for a whole run of checks by HL_LOOK (site.mjs)
const lookQ = q.get("look") ?? (window as unknown as { __HL_LOOK__?: string }).__HL_LOOK__;
const look = lookQ === "b" ? "b" : lookQ === "c" ? "c" : "a";

const STATES: Record<string, HanglineStill> = {
  rest: { index },
  hover: { index, hover: 2 },
  detail: { index, open: true, view: "worn" },
  "detail-back": { index, open: true, view: "back" },
  "detail-close": { index, open: true, view: "detail" },
  guide: { index, open: true, sizeGuide: true },
  tray: { category: "accessories" },
  "tray-chosen": { category: "accessories", chosen: 1 },
  bag: { index, bag: true },
  sized: { index, size: "S" },
};

document.documentElement.dataset.theme = theme;
(window as unknown as { __HL_REVIEW__: boolean }).__HL_REVIEW__ = true;
const root = createRoot(document.getElementById("root")!);
const demo = q.get("demo");
const still = state === "live" ? undefined : (STATES[state] ?? STATES.rest);
root.render(
  demo === "section" ? <InAPage theme={theme} look={look} /> : demo === "small" ? <SmallRail theme={theme} look={look} /> : <Store theme={theme} still={still} failAdds={q.get("fail") === "1"} rtl={q.get("dir") === "rtl"} look={look} />,
);

// the no-JS row's pictures are lazy and hidden while scripts run: they never load, and must not be waited for
const shown = () => [...document.images].filter((im) => im.loading !== "lazy");

async function settle() {
  await document.fonts.ready;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 50));
    const imgs = shown();
    if (imgs.length && imgs.every((im) => im.complete)) break;
  }
  await Promise.all(shown().map((im) => im.decode().catch(() => undefined)));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  (window as unknown as { __done: unknown }).__done = { images: document.images.length };
}
settle();
