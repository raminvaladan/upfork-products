// What the page talks to. Every call is fire and forget, so the room can live on this thread or in a worker,
// and the page never needs to know which.
import { createEngine, type RoomAssets } from "./engine";
import type { WallLayout } from "./layout";
import { createRoom } from "./room";

export type RoomInit = {
  assets: RoomAssets;
  reduced: boolean;
  torch: boolean;
  rtl: boolean;
  detailTop: number;
  day: number;
  onReady: () => void;
  onFail: () => void;
  onPanelClear: () => void;
};

export type RoomClient = {
  setLayout: (layout: WallLayout, width: number, height: number, dpr: number) => void;
  setTheme: (day: number) => void;
  hover: (index: number) => void;
  open: (index: number, instant?: boolean) => void;
  close: () => void;
  pointer: (x: number, y: number) => void;
  pointerLeft: () => void;
  setScroll: (y: number) => void;
  pulse: (index: number) => void;
  setBag: (open: boolean) => void;
  closerLook: (zoom: number, u?: number, v?: number, omega?: number) => void;
  preload: (index: number) => void;
};

/** The room on this thread. */
export function startRoomHere(canvas: HTMLCanvasElement | OffscreenCanvas, init: RoomInit): RoomClient | null {
  let engine: ReturnType<typeof createEngine>;
  try {
    engine = createEngine(canvas);
  } catch {
    init.onFail();
    return null;
  }
  const room = createRoom(engine, { torch: init.torch, reduced: init.reduced, rtl: init.rtl, detailTop: init.detailTop, onPanelClear: init.onPanelClear });
  room.setTheme(init.day, true);
  const loaded = new Set<number>();
  let ready = false;
  const queued: (() => void)[] = [];
  const whenReady = (fn: () => void) => {
    if (ready) fn();
    else queued.push(fn);
  };
  engine
    .load(init.assets)
    .then(() => {
      ready = true;
      for (const fn of queued) fn();
      queued.length = 0;
      init.onReady();
    })
    .catch(() => init.onFail());

  return {
    setLayout: (layout, width, height, dpr) => whenReady(() => room.setLayout(layout, width, height, dpr)),
    setTheme: (day) => room.setTheme(day),
    hover: (i) => whenReady(() => room.hover(i)),
    open: (i, instant) => whenReady(() => room.open(i, instant)),
    close: () => whenReady(() => room.close()),
    pointer: (x, y) => whenReady(() => room.pointer(x, y)),
    pointerLeft: () => whenReady(() => room.pointerLeft()),
    setScroll: (y) => whenReady(() => room.setScroll(y)),
    pulse: (i) => whenReady(() => room.pulse(i)),
    setBag: (open) => whenReady(() => room.setBag(open)),
    closerLook: (zoom, u, v, omega) => whenReady(() => room.closerLook(zoom, u, v, omega)),
    preload: (i) => {
      const n = init.assets.shoes.length;
      for (const k of [i - 1, i, i + 1]) {
        if (k < 0 || k >= n || loaded.has(k)) continue;
        loaded.add(k);
        void engine.useLarge(k).then(() => room.wake());
      }
    },
  };
}
