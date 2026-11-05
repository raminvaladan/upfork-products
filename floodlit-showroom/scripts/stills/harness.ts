// A plain page that draws one still of the room and says when it is done. Used only to make review stills.
import { focalLength, focusFrame, restPose } from "../../registry/floodlit/camera";
import { createEngine, type RoomShoe, type RoomState, type ShoeState } from "../../registry/floodlit/engine";
import { layoutWall } from "../../registry/floodlit/layout";
import { lightingAt } from "../../registry/floodlit/lighting";
import { shoePhotos } from "../../registry/varsa/demo/photos";

// The wall's order: rows of 5. The court shoe was shot from below, so it stands in the top row.
const ORDER = ["neon-racer", "court-panel", "red-high", "mesh-runner", "cobalt-runner", "white-trainer", "olive-trail", "black-lace", "lagoon-low", "slate-gym"];
const NAMES: Record<string, string> = {
  "neon-racer": "Race shoe", "court-panel": "Court trainer", "red-high": "High-top", "mesh-runner": "Road runner", "cobalt-runner": "Road runner",
  "white-trainer": "Training shoe", "olive-trail": "Trail shoe", "black-lace": "Everyday trainer", "lagoon-low": "Low court", "slate-gym": "Gym shoe",
};
const PRICES = [172, 139, 158, 124, 136, 118, 164, 142, 129, 112];

const q = new URLSearchParams(location.search);
const theme = q.get("theme") === "day" ? 1 : 0;
const mode = q.get("state") ?? "rest";
const target = Number(q.get("shoe") ?? 0);
const frames = Number(q.get("frames") ?? 16);
const idle = Number(q.get("idle") ?? 0);

const canvas = document.getElementById("room") as HTMLCanvasElement;
const overlay = document.getElementById("overlay") as HTMLDivElement;

async function main() {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const dpr = window.devicePixelRatio;
  const photos = ORDER.map((id) => shoePhotos.find((p) => p.id === id)!);
  const assets: RoomShoe[] = photos.map((p) => ({
    id: p.id,
    aspect: p.width / p.height,
    baseline: p.baseline,
    ledColor: p.ledColor,
    src: p.sizes["960"],
    large: p.sizes["2000"] ?? p.sizes.max,
    shadow: p.shadow,
  }));
  const layout = layoutWall(W, photos.map((p) => ({ aspect: p.width / p.height, baseline: p.baseline, contact: p.contact })));

  const engine = createEngine(canvas);
  await engine.load({
    shoes: assets,
    wall: { albedo: "/wall/painted-plaster-albedo.webp", normal: "/wall/painted-plaster-normal.webp", detail: "/wall/painted-plaster-detail.webp" },
    noise: "/wall/blue-noise.png",
  });

  const lighting = lightingAt(theme);
  const baseExposure = lighting.shoeExposure;
  const shoes: ShoeState[] = assets.map(() => ({ level: idle, exposure: baseExposure, mipBias: 0, fade: 1, panelAmount: 0 }));
  let pose = restPose(layout, W, H);
  const state: RoomState = { lighting, pose, shoes, panelFade: [0, 0], ambientScale: 1, keyScale: 1, reliefScale: 1, mapBias: 0, detailScale: 1, worldDim: 1, torch: { x: 0, y: 0, power: 0 } };

  if (mode === "hover") {
    shoes[target].level = 1;
    shoes[target].exposure = theme ? 1 : 0.98;
  } else if (mode === "focus") {
    const frame = focusFrame(layout.slots[target], W, H);
    pose = frame.pose;
    state.pose = pose;
    // In focus the strip is the key. The wall light steps back, so the wall reads the same at every shelf.
    state.ambientScale = theme ? 1.72 : 0.74;
    state.keyScale = theme ? 0.12 : 0.07;
    state.reliefScale = 1;
    state.mapBias = 1.1;
    state.detailScale = 4.5;
    state.panelFade = frame.panelFade;
    shoes.forEach((s, i) => {
      s.level = 0;
      s.exposure = theme ? 0.86 : 0.3;
      s.mipBias = 1.6;
      s.panelAmount = i !== target ? 1 : 0;
    });
    shoes[target] = { level: 1, exposure: 1, mipBias: 0, fade: 1, panelAmount: 0 };
    await engine.useLarge(target);
    if (target > 0) await engine.useLarge(target - 1);
    if (target < assets.length - 1) await engine.useLarge(target + 1);
  }

  // The page itself: the demo's words and captions, so the composition can be judged with them.
  document.body.style.background = theme ? "#DEDAD1" : "#141316";
  const ink = theme ? "#17161A" : "#F3F1EC";
  const muted = theme ? "#5E5C57" : "#A9A6A0";
  if (mode !== "focus") {
    // Captions line up with where the slab's front edge really lands, through the one camera.
    const f = focalLength(W);
    const toScreen = (x: number, y: number, z: number) => {
      const k = f / (pose.z - z);
      return [W / 2 + (x - pose.x) * k + (pose.shiftX * W) / 2, H / 2 + (y - pose.y) * k - (pose.shiftY * H) / 2];
    };
    const top = toScreen(0, 0, 0)[1];
    const left = Math.max(16, W * 0.04);
    let html = `<div style="position:absolute;left:${left}px;top:${top + layout.headerHeight * 0.2}px;color:${ink}">
      <div style="font:600 14px/1.4 var(--t);color:${muted};letter-spacing:.02em">The night session</div>
      <div style="font:600 ${Math.round(W * 0.031)}px/1.08 var(--d);letter-spacing:-.018em;margin-top:6px;font-stretch:112%">Pick your pair<br>under the lights.</div>
    </div>`;
    layout.slots.forEach((slot, i) => {
      const [capL, capT] = toScreen(slot.slab.x0, slot.captionY, 48);
      const [capR] = toScreen(slot.slab.x1, slot.captionY, 48);
      html += `<div style="position:absolute;left:${capL + 2}px;top:${capT}px;width:${capR - capL - 4}px;display:flex;justify-content:space-between;font:500 14px/1.3 var(--t);color:${mode === "hover" && i === target ? ink : muted};font-variant-numeric:tabular-nums"><span>${NAMES[assets[i].id]}</span><span>$${PRICES[i]}</span></div>`;
    });
    const [hintX, hintY] = toScreen(0, layout.slots[layout.slots.length - 1].captionY + 96, 0);
    void hintX;
    html += `<div style="position:absolute;left:0;right:0;text-align:center;top:${hintY}px;font:500 14px/1.4 var(--t);color:${muted}">Point at a shelf to light it. Click to walk up.</div>`;
    overlay.innerHTML = html;
  }

  requestAnimationFrame(() => {
    engine.renderStill(layout, W, H, dpr, state, frames);
    const report = { ...engine.info(), W, H, dpr, pose };
    console.log("STILL", JSON.stringify(report));
    (window as unknown as { __done: unknown }).__done = report;
  });
}

main().catch((error) => {
  console.error("FAILED", String(error));
  (window as unknown as { __done: unknown }).__done = { error: String(error) };
});
