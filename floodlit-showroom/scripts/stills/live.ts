// The room in motion, with nothing else: a page for pointer, keyboard and frame-by-frame proofs.
import { createEngine, type RoomShoe } from "../../registry/floodlit/engine";
import { layoutWall } from "../../registry/floodlit/layout";
import { createRoom, type FrameInfo } from "../../registry/floodlit/room";
import { shoePhotos } from "../../registry/varsa/demo/photos";

const ORDER = ["neon-racer", "court-panel", "red-high", "mesh-runner", "cobalt-runner", "white-trainer", "olive-trail", "black-lace", "lagoon-low", "slate-gym"];

const q = new URLSearchParams(location.search);
const manual = q.get("manual") === "1";
const canvas = document.getElementById("room") as HTMLCanvasElement;

type Page = Window & {
  __room?: ReturnType<typeof createRoom>;
  __log?: FrameInfo[];
  __advance?: (ms: number) => boolean;
  __ready?: boolean;
  __clock?: number;
  __renderer?: string;
};
const page = window as unknown as Page;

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
  page.__renderer = engine.info().renderer;

  const log: FrameInfo[] = [];
  page.__log = log;
  page.__clock = 1000;
  const room = createRoom(engine, {
    now: manual ? () => page.__clock! : undefined,
    onFrame: (info) => log.push({ ...info, pose: { ...info.pose } }),
  });
  page.__room = room;
  room.setLayout(layout, W, H, dpr);
  room.setTheme(q.get("theme") === "day" ? 1 : 0);
  page.__advance = (ms: number) => {
    page.__clock! += ms;
    return room.manualStep(page.__clock!);
  };

  const loaded = new Set<number>();
  const preload = (i: number) => {
    for (const k of [i - 1, i, i + 1]) {
      if (k < 0 || k >= assets.length || loaded.has(k)) continue;
      loaded.add(k);
      void engine.useLarge(k).then(() => room.wake());
    }
  };

  canvas.addEventListener("pointermove", (e) => {
    room.pointer(e.clientX, e.clientY);
    if (room.focused < 0) {
      const i = room.pick(e.clientX, e.clientY);
      room.hover(i);
      canvas.style.cursor = i >= 0 ? "pointer" : "default";
      if (i >= 0) preload(i);
    }
  });
  canvas.addEventListener("pointerleave", () => {
    room.pointerLeft();
    room.hover(-1);
  });
  canvas.addEventListener("click", (e) => {
    const i = room.pick(e.clientX, e.clientY);
    if (i >= 0 && i !== room.focused) {
      preload(i);
      room.open(i);
    } else if (i < 0) {
      room.close();
    }
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") room.close();
    if (room.focused >= 0 && e.key === "ArrowRight") {
      preload((room.focused + 1) % assets.length);
      room.step(1);
    }
    if (room.focused >= 0 && e.key === "ArrowLeft") {
      preload((room.focused - 1 + assets.length) % assets.length);
      room.step(-1);
    }
  });
  page.__ready = true;
}

main().catch((error) => {
  console.error("FAILED", String(error));
});
