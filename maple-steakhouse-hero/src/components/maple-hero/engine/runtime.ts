// Maple's runtime: one requestAnimationFrame loop that reads the guest's inputs, runs the controller, keeps the
// frame store on the right route, draws when something changed, and moves the speech bubble's anchor with her
// muzzle. It is loaded with a dynamic import after first paint; until it draws its first frame the poster stands in.
// No React state is touched per frame or per pointer move.

import type { MapleBus } from "../bus";
import type { HeroSettings } from "../hero-settings";
import { approvalScript, introScript, MapleController, resolveGoal, type Goal, type InputSnapshot, type ScriptRunner } from "./controller";
import { chooseTier, DECODE_BUDGET_MB, deviceClass, FrameStore } from "./frame-store";
import { gazeToSource, sourceToIndex, type Point } from "./gaze";
import { CanvasRenderer } from "./renderer-2d";
import { GLRenderer } from "./renderer-gl";
import { fitFrame, resolveDraw, type PaletteUniforms, type Renderer } from "./renderer";
import { hexToRgb } from "./scarf";
import type { MapleManifest, TierName } from "./types";

export interface PaletteLook {
  scarf: string | null;
  rim: string;
  rimStrength: number;
}

export interface RuntimeOptions {
  hero: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  /** The plates' row: the board zone and the line her gaze follows. */
  board: HTMLElement | null;
  /** Moved to her mouth every frame (the bubble's tail points at it). */
  anchor: HTMLElement | null;
  bus: MapleBus;
  manifest: MapleManifest;
  settings: Pick<HeroSettings, "gaze" | "timings">;
  palette: PaletteLook;
  /** "off" forces the Canvas 2D fallback (?gl=0). */
  gl?: "auto" | "off";
  /** Shows the scarf mask instead of the frame (?debug=mask). */
  maskView?: boolean;
  tier?: TierName;
  /** Collects frame times and exposes the state on window.__maple (?debug). */
  debug?: boolean;
  /** The canvas drew its first real frame: fade the poster out. */
  onFirstFrame?: (kind: "gl" | "2d") => void;
  /** The intro reached the smile: time for her first line. */
  onIntroLine?: () => void;
}

export interface MapleRuntime {
  readonly kind: "gl" | "2d";
  setPalette(p: PaletteLook, animate: boolean): void;
  /** The layout moved (fonts, breakpoint): measure again. */
  invalidate(): void;
  dispose(): void;
}

type Rect = { left: number; top: number; width: number; height: number };

/** The bubble's right edge sits this far left of its anchor (maple-hero.css, .mh-bubble { right }). */
const BUBBLE_RIGHT = 34;

const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

const lerp3 = (a: number[], b: number[], t: number): [number, number, number] => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

function uniformsFor(p: PaletteLook, meanLuma: number): PaletteUniforms {
  return {
    scarf: p.scarf ? hexToRgb(p.scarf) : [0, 0, 0],
    scarfAmount: p.scarf ? 1 : 0,
    rim: hexToRgb(p.rim),
    rimStrength: p.rimStrength,
    meanLuma,
  };
}

export function startMaple(o: RuntimeOptions): MapleRuntime {
  const { manifest, bus, settings } = o;
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } }) : undefined;
  const tierName =
    o.tier ??
    chooseTier({
      viewportWidth: window.innerWidth,
      devicePixelRatio: window.devicePixelRatio,
      saveData: nav?.connection?.saveData,
      effectiveType: nav?.connection?.effectiveType,
    });
  const tier = manifest.tiers[tierName];
  const budget = DECODE_BUDGET_MB[deviceClass({ deviceMemory: nav?.deviceMemory, hardwareConcurrency: nav?.hardwareConcurrency })];
  const dprCap = tierName === "mobile" ? 1.5 : 2;

  // --- renderer -------------------------------------------------------------------------------------------------

  let gl: GLRenderer | null = null;
  if (o.gl !== "off") {
    try {
      gl = new GLRenderer(o.canvas);
      gl.setMaskView(Boolean(o.maskView));
    } catch {
      gl = null;
    }
  }
  const renderer = (gl ?? new CanvasRenderer(o.canvas)) as Renderer<unknown>;

  // --- frame store ----------------------------------------------------------------------------------------------
  const store = new FrameStore<unknown>({
    tier,
    budgetBytes: budget * 1024 * 1024,
    sink: { upload: (b) => renderer.upload(b), release: (h) => renderer.release(h) },
    decode:
      renderer.kind === "gl"
        ? (blob) => createImageBitmap(blob, { premultiplyAlpha: "premultiply", colorSpaceConversion: "none" })
        : (blob) => createImageBitmap(blob),
  });
  gl?.onContext(
    () => store.lost(),
    () => {
      store.restored();
      dirty = true;
    },
  );

  // --- controller -----------------------------------------------------------------------------------------------
  const t = settings.timings;
  const clipRange = (name: "lower" | "axis" | "rise") => {
    const src = tier.clips[name].src;
    return { from: src[0], to: src[src.length - 1] };
  };
  const controller = new MapleController({
    clips: { lower: clipRange("lower"), axis: clipRange("axis"), rise: clipRange("rise") },
    junction: manifest.junction.source,
    fps: manifest.source.fps,
    junctionFrames: t.intro.junctionFrames,
    lowerSpeed: t.intro.lowerSpeed,
    riseSpeed: t.riseSpeed,
    riseReverseSpeed: t.riseReverseSpeed,
    spring: settings.gaze.spring,
    fastSpring: settings.gaze.fastSpring,
    nod: t.nod,
  });

  // --- palette (tweened) ----------------------------------------------------------------------------------------
  let palFrom = uniformsFor(o.palette, manifest.scarf.meanLuma);
  let palTo = palFrom;
  let palT = 1;
  let palDuration = t.paletteFadeMs / 1000;
  renderer.setPalette(palFrom);

  function paletteNow(): PaletteUniforms {
    if (palT >= 1) return palTo;
    const e = palT < 0.5 ? 2 * palT * palT : 1 - Math.pow(-2 * palT + 2, 2) / 2;
    // Native has no colour of its own: it fades by amount, holding the other side's colour.
    const fromScarf = palFrom.scarfAmount ? palFrom.scarf : palTo.scarf;
    const toScarf = palTo.scarfAmount ? palTo.scarf : palFrom.scarf;
    return {
      scarf: lerp3(fromScarf, toScarf, e),
      scarfAmount: palFrom.scarfAmount + (palTo.scarfAmount - palFrom.scarfAmount) * e,
      rim: lerp3(palFrom.rim, palTo.rim, e),
      rimStrength: palFrom.rimStrength + (palTo.rimStrength - palFrom.rimStrength) * e,
      meanLuma: palTo.meanLuma,
    };
  }

  // --- measuring (cached; refreshed on resize and scroll, never per frame) --------------------------------------
  let rects: { hero: Rect; stage: Rect; board: Rect | null } | null = null;
  /** The bubble's left edge may not cross this x (stage px): the copy column beside her, when there is one. */
  let bubbleMinLeft = -Infinity;
  let bubbleWidth = 0;
  const bubbleEl = o.anchor?.querySelector<HTMLElement>(".mh-bubble") ?? null;
  const targetCache = new WeakMap<HTMLElement, Point>();
  let measureGen = 0;
  const targetGen = new WeakMap<HTMLElement, number>();
  function measure() {
    rects = { hero: rectOf(o.hero), stage: rectOf(o.stage), board: o.board ? rectOf(o.board) : null };
    measureGen++;
    const copy = o.hero.querySelector<HTMLElement>(".mh-copy");
    const c = copy ? copy.getBoundingClientRect() : null;
    // Only when the copy column stands beside the stage (desktop); on phones it flows above and below her.
    bubbleMinLeft = c && c.width > 0 && c.right <= rects.stage.left + rects.stage.width * 0.5 ? c.right + 12 - rects.stage.left : -Infinity;
    bubbleWidth = bubbleEl?.offsetWidth ?? 0;
    const w = Math.max(1, Math.round(rects.stage.width * Math.min(window.devicePixelRatio || 1, dprCap)));
    const h = Math.max(1, Math.round(rects.stage.height * Math.min(window.devicePixelRatio || 1, dprCap)));
    renderer.resize(w, h);
    dirty = true;
  }
  function targetPoint(el: HTMLElement): Point {
    if (targetGen.get(el) === measureGen) return targetCache.get(el)!;
    const point = (el.querySelector("[data-gaze-point]") as HTMLElement | null) ?? el;
    const r = point.getBoundingClientRect();
    const p = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    targetCache.set(el, p);
    targetGen.set(el, measureGen);
    return p;
  }
  /** Her neutral muzzle on the page: the gaze angles are measured from it. */
  function muzzleH(): Point {
    const s = rects!.stage;
    const d = fitFrame(s.width, s.height, tier.frame.width, tier.frame.height);
    return { x: s.left + d.x + manifest.muzzle.neutral[0] * d.w, y: s.top + d.y + manifest.muzzle.neutral[1] * d.h };
  }
  const axisYaw = tier.clips.axis.yaw ?? tier.clips.axis.src.map((_, i, a) => i / (a.length - 1));
  const toAxis = (p: Point) => gazeToSource(p, muzzleH(), axisYaw, tier.clips.axis.src, settings.gaze);

  // --- inputs ---------------------------------------------------------------------------------------------------
  let pointer: { x: number; y: number; zone: "board" | "above" | "outside" } | null = null;
  let zoneSince = 0;
  let touchMode = false;
  const zoneOf = (x: number, y: number): "board" | "above" | "outside" => {
    const r = rects!;
    if (x < r.hero.left || x > r.hero.left + r.hero.width || y < r.hero.top || y > r.hero.top + r.hero.height) return "outside";
    const b = r.board;
    if (b && x >= b.left - 8 && x <= b.left + b.width + 8 && y >= b.top && y <= b.top + b.height) return "board";
    return "above";
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") {
      touchMode = true;
      return;
    }
    touchMode = false;
    if (!rects) measure();
    const zone = zoneOf(e.clientX, e.clientY);
    if (!pointer || pointer.zone !== zone) zoneSince = performance.now();
    pointer = { x: e.clientX, y: e.clientY, zone };
  };
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (pointer?.zone !== "outside") zoneSince = performance.now();
    pointer = pointer ? { ...pointer, zone: "outside" } : null;
  };
  const onScroll = () => {
    rects = null;
  };
  o.hero.addEventListener("pointermove", onMove, { passive: true });
  o.hero.addEventListener("pointerdown", onMove, { passive: true });
  o.hero.addEventListener("pointerleave", onLeave, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  const ro = new ResizeObserver(() => {
    rects = null;
  });
  ro.observe(o.hero);
  ro.observe(o.stage);

  // --- scripts --------------------------------------------------------------------------------------------------
  let script: ScriptRunner | null = null;
  let introState: "waiting" | "running" | "done" = "waiting";
  let visibleAt = 0;
  let coarse = false;
  store.on("coarse", () => {
    coarse = true;
  });
  const detach = bus.attach();
  const offBus = bus.on((e) => {
    // A new line changes the bubble's width: measure it again once it has laid out.
    if (e.type === "say") requestAnimationFrame(() => (bubbleWidth = bubbleEl?.offsetWidth ?? bubbleWidth));
    if (e.type === "approve") {
      const line = e.line;
      if (introState !== "done") finishIntro();
      script = approvalScript(controller.state === "smiling", t.approvalHold, (ev) => {
        if (ev === "approved") bus.say(line, true);
      });
    }
  });
  function finishIntro() {
    if (introState === "done") return;
    introState = "done";
    bus.emit({ type: "intro-done" });
  }

  // --- the loop -------------------------------------------------------------------------------------------------
  let raf = 0;
  let last = 0;
  let running = false;
  let visible = false;
  let dirty = true;
  let lastKey = "";
  let goal: Goal = { kind: "idle" };
  let firstFrame = false;
  let anchorX = NaN;
  let anchorY = NaN;
  let anchorVX = 0;
  let anchorVY = 0;
  let lastAnchor = "";
  const frameTimes: number[] = [];

  function muzzleAt(clip: "lower" | "axis" | "rise", s: number): [number, number] {
    const c = tier.clips[clip];
    const idx = sourceToIndex(c.src, s);
    const i0 = Math.floor(idx);
    const i1 = Math.min(c.src.length - 1, i0 + 1);
    const f = idx - i0;
    const a = c.muzzle[i0];
    const b = c.muzzle[i1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }

  const slow: [number, number, string][] = [];
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const began = o.debug ? performance.now() : 0;
    frameBody(now);
    if (o.debug) {
      const took = performance.now() - began;
      if (took > 6 && slow.length < 200) slow.push([Math.round(now), +took.toFixed(1), `${controller.segment}`]);
    }
  }

  function frameBody(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    if (o.debug && last) {
      frameTimes.push(now - last);
      if (frameTimes.length > 1200) frameTimes.shift();
    }
    last = now;
    if (!rects) measure();

    // The intro starts once she is half in view and the first frames are in (or after maxWait).
    if (introState === "waiting" && visible && (coarse || (visibleAt && now - visibleAt > t.intro.maxWait * 1000))) {
      introState = "running";
      script = introScript(t.intro, { from: tier.clips.axis.src[0], to: tier.clips.axis.src[tier.clips.axis.src.length - 1] }, (ev) => {
        if (ev === "intro") {
          o.onIntroLine?.();
          finishIntro();
        }
      });
    }

    const scriptGoal = script ? script.update(dt, controller) : null;
    if (script?.done) {
      if (script.name === "intro") finishIntro();
      script = null;
    }
    const target = bus.gazeTarget();
    const touch = bus.touchState();
    const snapshot: InputSnapshot = {
      now,
      script: script && scriptGoal ? { goal: scriptGoal, yieldsTo: script.yieldsTo } : null,
      gazeTarget: target && (!touchMode || target.kind === "card") ? { point: targetPoint(target.el), kind: target.kind } : null,
      pointer: touchMode ? null : pointer,
      zoneSince,
      touch: touchMode && touch ? { target: touch.el ? targetPoint(touch.el) : null, lastAt: touch.at } : null,
      boardY: rects!.board ? rects!.board.top + rects!.board.height * 0.42 : rects!.hero.top + rects!.hero.height * 0.85,
      introDone: introState === "done",
    };
    const next = resolveGoal(snapshot, goal, { dwellMs: settings.gaze.dwellMs, touchIdleMs: settings.gaze.touchIdleMs, toAxis });
    // A guest took over the intro: it ends here, and she carries on from where she is.
    if (script?.name === "intro" && snapshot.script && next !== snapshot.script.goal) {
      script = null;
      finishIntro();
    }
    // A guest who acts before the intro starts gets Maple straight away; the intro is skipped.
    if (introState === "waiting" && next.kind !== "idle") finishIntro();
    goal = next;
    controller.setGoal(goal);
    const spec = controller.update(dt);
    store.setRoute(controller.route);

    // Palette tween.
    if (palT < 1) {
      palT = Math.min(1, palT + dt / palDuration);
      renderer.setPalette(paletteNow());
      dirty = true;
    }

    // Draw only when the frame, the blend, the palette or the size changed.
    const { layers, mix } = resolveDraw(store, tier, spec);
    const key = `${layers.map((l) => l.id).join("+")}|${mix.toFixed(3)}|${store.version}`;
    if (layers.length && (dirty || key !== lastKey)) {
      const d = fitFrame(o.canvas.width, o.canvas.height, tier.frame.width, tier.frame.height);
      renderer.draw(layers as never, mix, d);
      lastKey = key;
      dirty = false;
      if (!firstFrame) {
        firstFrame = true;
        o.onFirstFrame?.(renderer.kind);
      }
    }

    // The bubble's anchor: her mouth in the frame being drawn, followed with a light spring.
    if (o.anchor) {
      const [ax, ay] = spec.b
        ? (() => {
            const a = muzzleAt(spec.a.clip, spec.a.s);
            const b = muzzleAt(spec.b.clip, spec.b.s);
            return [a[0] + (b[0] - a[0]) * spec.mix, a[1] + (b[1] - a[1]) * spec.mix] as [number, number];
          })()
        : muzzleAt(spec.a.clip, spec.a.s);
      const s = rects!.stage;
      const d = fitFrame(s.width, s.height, tier.frame.width, tier.frame.height);
      // Her mouth, but never so far left that the bubble (up and to its left) runs under the copy column.
      const tx = Math.max(d.x + ax * d.w, bubbleMinLeft + bubbleWidth + BUBBLE_RIGHT);
      const ty = d.y + ay * d.h;
      if (Number.isNaN(anchorX)) {
        anchorX = tx;
        anchorY = ty;
      }
      const k = 90;
      const c = 2 * Math.sqrt(k);
      anchorVX += (k * (tx - anchorX) - c * anchorVX) * dt;
      anchorVY += (k * (ty - anchorY) - c * anchorVY) * dt;
      anchorX += anchorVX * dt;
      anchorY += anchorVY * dt;
      const ak = `${anchorX.toFixed(1)},${anchorY.toFixed(1)}`;
      if (ak !== lastAnchor) {
        // From here on the transform places it; the server's percentage position steps aside.
        if (!lastAnchor) {
          o.anchor.style.left = "0px";
          o.anchor.style.top = "0px";
        }
        lastAnchor = ak;
        o.anchor.style.transform = `translate3d(${anchorX.toFixed(1)}px, ${anchorY.toFixed(1)}px, 0)`;
      }
    }
  }

  function setRunning(on: boolean) {
    if (on === running) return;
    running = on;
    if (on) {
      last = 0;
      raf = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(raf);
    }
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        visible = e.intersectionRatio >= t.intro.visible;
        if (visible && !visibleAt) visibleAt = performance.now();
        setRunning(e.isIntersecting && !document.hidden);
      }
    },
    { threshold: [0, t.intro.visible] },
  );
  io.observe(o.hero);
  const onVisibility = () => {
    if (document.hidden) setRunning(false);
    else {
      const r = o.hero.getBoundingClientRect();
      setRunning(r.bottom > 0 && r.top < window.innerHeight);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  store.start();

  if (o.debug) {
    (window as unknown as { __maple: unknown }).__maple = {
      tier: tierName,
      renderer: renderer.kind,
      budgetMB: budget,
      get state() {
        return { state: controller.state, segment: controller.segment, position: controller.position, goal, intro: introState };
      },
      get store() {
        return { residentMB: +(store.residentBytes / 1048576).toFixed(1), version: store.version };
      },
      frameTimes,
      slow,
      resetFrameTimes: () => {
        frameTimes.splice(0);
        slow.splice(0);
      },
      muzzle: () => (rects ? muzzleH() : null),
    };
  }

  return {
    get kind() {
      return renderer.kind;
    },
    setPalette(p, animate) {
      palFrom = paletteNow();
      palTo = uniformsFor(p, manifest.scarf.meanLuma);
      palDuration = animate ? t.paletteFadeMs / 1000 : 1e-6;
      palT = 0;
      if (!running) {
        palT = 1;
        renderer.setPalette(palTo);
        dirty = true;
      }
    },
    invalidate() {
      rects = null;
    },
    dispose() {
      setRunning(false);
      io.disconnect();
      ro.disconnect();
      offBus();
      detach();
      document.removeEventListener("visibilitychange", onVisibility);
      o.hero.removeEventListener("pointermove", onMove);
      o.hero.removeEventListener("pointerdown", onMove);
      o.hero.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll, { capture: true });
      store.dispose();
      renderer.dispose();
    },
  };
}
