// A plain page that renders one still of the store and says when its pictures are decoded. Review only.
import { createRoot } from "react-dom/client";
import Store from "../../registry/demos/store";
import type { HanglineStill } from "../../registry/hangline/types";
import "../../registry/hangline/hangline.css";

const q = new URLSearchParams(location.search);
const theme = q.get("theme") === "dark" ? "dark" : "light";
const state = q.get("state") ?? "rest";
const index = Number(q.get("index") ?? 0);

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
root.render(<Store theme={theme} still={state === "live" ? undefined : (STATES[state] ?? STATES.rest)} failAdds={q.get("fail") === "1"} />);

async function settle() {
  await document.fonts.ready;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 50));
    const imgs = [...document.images];
    if (imgs.length && imgs.every((im) => im.complete)) break;
  }
  await Promise.all([...document.images].map((im) => im.decode().catch(() => undefined)));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  (window as unknown as { __done: unknown }).__done = { images: document.images.length };
}
settle();
