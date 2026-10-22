// Maple's runtime: one requestAnimationFrame loop that reads the guest's inputs, runs the controller, keeps the
// frame store on the right route, draws when something changed, and keeps her speech beside her head. It is loaded with a dynamic import after first paint; until it draws its first frame the poster stands in.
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
  /** Holds her speech (.mh-say), laid over the stage: the runtime places it beside her head every frame. */
  anchor: HTMLElement | null;
  bus: MapleBus;
  manifest: MapleManifest;
  settings: Pick<HeroSettings, "gaze" | "timings" | "render">;
  palette: PaletteLook;
  /** "off" forces the Canvas 2D fallback (?gl=0). */
  gl?: "auto" | "off";
  /** Shows the scarf mask instead of the frame (?debug=mask). */
  maskView?: boolean;
  /** Overrides settings.render.sharpness (?sharp=0.4, for comparing). */
  sharpness?: number;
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

/** Her speech keeps this far from her head (px), and this far from the hero's edges and the copy column. */
const SAY_GAP = 22;
const SAY_MARGIN = 16;
/** The widest the speech may be (px); narrower when the room beside her is. */
const SAY_MAX = 280;
const SAY_MIN = 150;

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
      gl.setSharpness(o.sharpness ?? settings.render.sharpness);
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
      wake();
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
    smileTurn: t.smileTurn,
    riseReverseSpeed: t.riseReverseSpeed,
    spring: settings.gaze.spring,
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
  /**
   * Where her speech may go (stage px): inside the hero's edges, below the nav, and clear of the copy column's
   * blocks (headline, lede, card) that stand beside her at the card's height.
   */
  let sayBounds = { left: -Infinity, maxX: Infinity, minY: -Infinity, blocks: [] as { top: number; bottom: number; right: number }[] };
  /** The leftmost x the card may start at, for a card spanning [top, bottom] (stage px). */
  const sayMinX = (top: number, bottom: number) =>
    sayBounds.blocks.reduce((x, b) => (b.bottom > top - SAY_MARGIN && b.top < bottom + SAY_MARGIN ? Math.max(x, b.right + SAY_MARGIN) : x), sayBounds.left);
  const sayEl = o.anchor?.querySelector<HTMLElement>(".mh-say") ?? null;
  const sayCard = sayEl?.querySelector<HTMLElement>(".mh-say-card") ?? null;
  const sayPath = sayEl?.querySelector<SVGPathElement>(".mh-say-lead path") ?? null;
  const sayDot = sayEl?.querySelector<HTMLElement>(".mh-say-dot") ?? null;
  let sayW = 0;
  let sayH = 0;
  const sayRo = typeof ResizeObserver !== "undefined" && sayCard ? new ResizeObserver(() => {
    sayW = sayCard.offsetWidth;
    sayH = sayCard.offsetHeight;
  }) : null;
  if (sayCard) sayRo?.observe(sayCard);
  const targetCache = new WeakMap<HTMLElement, Point>();
  let measureGen = 0;
  const targetGen = new WeakMap<HTMLElement, number>();
  function measure() {
    rects = { hero: rectOf(o.hero), stage: rectOf(o.stage), board: o.board ? rectOf(o.board) : null };
    measureGen++;
    const copy = o.hero.querySelector<HTMLElement>(".mh-copy");
    const c = copy ? copy.getBoundingClientRect() : null;
    const nav = o.hero.querySelector<HTMLElement>(".mh-nav")?.getBoundingClientRect() ?? null;
    const st = rects.stage;
    const he = rects.hero;
    // The copy column counts only when it stands beside the stage (desktop); on phones it flows above and below her.
    const beside = copy && c && c.width > 0 && c.right <= st.left + st.width * 0.5;
    // Each block by what it shows: the text's own extent (a headline's box spans the whole column; its words do not),
    // or the card's box.
    const extent = (el: Element) => {
      if (el.querySelector(".mh-card")) return el.querySelector(".mh-card")!.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    };
    const blocks = beside
      ? [...copy.children].map(extent).filter((r) => r.width > 0 && r.height > 0).map((r) => ({ top: r.top - st.top, bottom: r.bottom - st.top, right: r.right - st.left }))
      : [];
    // Where the copy flows above her (phones), her speech stays below it.
    let floor = nav && nav.height > 0 ? nav.bottom : he.top;
    if (copy && !beside) for (const el of copy.children) {
      const r = extent(el);
      if (r.height > 0 && r.bottom <= st.top + st.height * 0.5) floor = Math.max(floor, r.bottom);
    }
    sayBounds = {
      left: he.left + SAY_MARGIN - st.left,
      maxX: he.left + he.width - SAY_MARGIN - st.left,
      minY: floor + 8 - st.top,
      blocks,
    };
    // A block that grew under her speech since it was placed: the speech finds a fresh place.
    if (!Number.isNaN(say.x) && say.x < sayMinX(say.y, say.y + sayH) - 2) sayLine = -1;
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
    wake();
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
    wake();
    if (e.pointerType === "touch") return;
    if (pointer?.zone !== "outside") zoneSince = performance.now();
    pointer = pointer ? { ...pointer, zone: "outside" } : null;
  };
  const onScroll = () => {
    rects = null;
    wake();
  };
  const onKey = () => wake();
  o.hero.addEventListener("pointermove", onMove, { passive: true });
  o.hero.addEventListener("pointerdown", onMove, { passive: true });
  o.hero.addEventListener("pointerleave", onLeave, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  o.hero.addEventListener("focusin", onKey);
  o.hero.addEventListener("keydown", onKey);
  const offPoke = bus.onPoke(wake);
  store.on("change", wake);
  const ro = new ResizeObserver(() => {
    wake();
    rects = null;
  });
  ro.observe(o.hero);
  ro.observe(o.stage);
  // The copy column's blocks change size as the fonts arrive and the ticket reprints: her speech keeps clear of them.
  for (const el of o.hero.querySelectorAll(".mh-copy > *, .mh-card")) ro.observe(el);

  // --- scripts --------------------------------------------------------------------------------------------------
  let script: ScriptRunner | null = null;
  /** The plate a running approval came from: ignored as a gaze target until the pointer leaves it. */
  let approvalFrom: HTMLElement | null = null;
  let introState: "waiting" | "running" | "done" = "waiting";
  let visibleAt = 0;
  let coarse = false;
  store.on("coarse", () => {
    coarse = true;
  });
  const detach = bus.attach();
  const offBus = bus.on((e) => {
    wake();
    // A new line: its side is chosen again on the next frame.
    if (e.type === "say") sayLine = -1;
    if (e.type === "approve") {
      const line = e.line;
      approvalFrom = e.from ?? null;
      if (introState !== "done") finishIntro();
      // She holds the smile while the line types, then for approvalHold.
      const hold = t.approvalHold + (line.length * t.typingMsPerChar + 320) / 1000;
      script = approvalScript(controller.state === "smiling", hold, (ev) => {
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
  /** In view in a shown tab. */
  let active = false;
  /** Resting: settled with nothing to do, the loop sleeps until an input wakes it. */
  let parked = false;
  let quiet = 0;
  let quietKey = "";
  let visible = false;
  let dirty = true;
  let lastKey = "";
  let goal: Goal = { kind: "idle" };
  let firstFrame = false;
  // Her speech: the side chosen for the current line, and its card and leader end, followed with a light spring.
  let sayLine = -1;
  let saySide: "left" | "right" | "top" = "left";
  /** The card's top relative to her mouth, chosen with the side (beside her mouth, or higher, beside her eyes). */
  let sayDy = 0;
  const say = { x: NaN, y: NaN, ex: NaN, ey: NaN, vx: 0, vy: 0, vex: 0, vey: 0 };
  let lastSay = "";
  const frameTimes: number[] = [];

  /** Her head's edges at a position on a clip (fractions; see HeadEdges), between the two nearest frames. */
  function headAt(clip: "lower" | "axis" | "rise", s: number): number[] {
    const c = tier.clips[clip];
    const idx = sourceToIndex(c.src, s);
    const i0 = Math.floor(idx);
    const i1 = Math.min(c.src.length - 1, i0 + 1);
    const f = idx - i0;
    return c.head[i0].map((v, k) => v + (c.head[i1][k] - v) * f);
  }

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
    let target = bus.gazeTarget();
    if (approvalFrom) {
      if (script?.name !== "approval" || (target && target.el !== approvalFrom) || (!target && pointer?.zone !== "board")) approvalFrom = null;
      else if (target?.el === approvalFrom) target = null;
    }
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
    // The lowering plays once, in the intro: past it, its atlases are let go.
    if (controller.segment === "track") store.retire("lower");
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

    const saying = Boolean(sayEl && sayCard && sayEl.dataset.show !== undefined);
    if (saying) placeSay(spec, dt);

    // Resting: nothing drawn for a while, no script, no tween, no line on screen, and no input whose meaning changes
    // with time (the dwell above the board, the idle time after a touch). The loop sleeps until an input wakes it.
    const timed =
      (pointer?.zone === "above" && now - zoneSince < settings.gaze.dwellMs + 100) ||
      (touchMode && touch && now - touch.at < settings.gaze.touchIdleMs + 100);
    if (introState === "done" && !script && palT >= 1 && !saying && !timed && key === quietKey) {
      if (++quiet > 45) {
        parked = true;
        update();
      }
    } else quiet = 0;
    quietKey = key;
  }

  /**
   * Her speech beside her head in the frame being drawn. Each new line picks its side once: left of her head, else
   * right of it, else above it, else whichever side has more room (narrower). The card and the leader's end follow
   * her with a light spring; when she turns so far that the card would run into the copy or off the hero, it goes.
   */
  function placeSay(spec: ReturnType<MapleController["update"]>, dt: number) {
    const st = rects!.stage;
    const d = fitFrame(st.width, st.height, tier.frame.width, tier.frame.height);
    const mix = spec.b ? spec.mix : 0;
    const h0 = headAt(spec.a.clip, spec.a.s);
    const m0 = muzzleAt(spec.a.clip, spec.a.s);
    const h = spec.b ? headAt(spec.b.clip, spec.b.s).map((v, k) => h0[k] + (v - h0[k]) * mix) : h0;
    const m = spec.b ? (() => { const mb = muzzleAt(spec.b!.clip, spec.b!.s); return [m0[0] + (mb[0] - m0[0]) * mix, m0[1] + (mb[1] - m0[1]) * mix]; })() : m0;
    const X = (f: number) => d.x + f * d.w;
    const cheekL = X(h[0]);
    const headL = X(h[1]);
    const cheekR = X(h[2]);
    const headR = X(h[3]);
    const top = d.y + h[4] * d.h;
    const mouthY = d.y + m[1] * d.h;
    const b = sayBounds;
    const line = Number(sayEl!.dataset.line) || 0;
    let snap = false;
    if (line !== sayLine) {
      sayLine = line;
      snap = true;
      // The card at its widest, then the room on each side.
      sayEl!.style.setProperty("--mh-say-max", `${SAY_MAX}px`);
      const w = Math.min(SAY_MAX, sayCard!.offsetWidth);
      const hgt = sayCard!.offsetHeight;
      // Heights to try beside her head: level with her mouth, then raised to her eyes (clear of what is below).
      const heights = [-hgt * 0.78, -hgt - 10, -hgt - 56].map((dy) => Math.max(b.minY, mouthY + dy) - mouthY);
      const leftAt = (dy: number) => headL - SAY_GAP - sayMinX(mouthY + dy, mouthY + dy + hgt);
      const right = b.maxX - (headR + SAY_GAP);
      const above = top - SAY_GAP - b.minY;
      let max = SAY_MAX;
      const fits = heights.find((dy) => leftAt(dy) >= w);
      if (fits !== undefined) {
        saySide = "left";
        sayDy = fits;
      } else if (right >= w) {
        saySide = "right";
        sayDy = heights[0];
      } else if (above >= hgt && b.maxX - sayMinX(top - SAY_GAP - hgt, top - SAY_GAP) >= w) {
        saySide = "top";
      } else {
        // Nowhere at full width: the roomiest place, narrower. Above her head counts too, for a card that grows a
        // line or two taller as it narrows.
        const best = heights.reduce((a, dy) => (leftAt(dy) > leftAt(a) ? dy : a), heights[0]);
        const tall = hgt * 1.6;
        const aboveRoom = above >= tall ? b.maxX - sayMinX(top - SAY_GAP - tall, top - SAY_GAP) : 0;
        if (aboveRoom >= SAY_MIN && aboveRoom > Math.max(leftAt(best), right)) {
          saySide = "top";
          max = Math.min(SAY_MAX, aboveRoom);
        } else if (leftAt(best) >= right) {
          saySide = "left";
          sayDy = best;
          max = Math.max(SAY_MIN, Math.min(SAY_MAX, leftAt(best)));
        } else {
          saySide = "right";
          sayDy = heights[0];
          max = Math.max(SAY_MIN, Math.min(SAY_MAX, right));
        }
      }
      sayEl!.dataset.side = saySide;
      sayEl!.style.setProperty("--mh-say-max", `${Math.round(max)}px`);
      sayW = sayCard!.offsetWidth;
      sayH = sayCard!.offsetHeight;
    }
    // Targets: the card's top-left and the leader's end beside her cheek, at her mouth.
    let tx: number;
    let ty: number;
    let ex: number;
    const ey = mouthY;
    if (saySide === "left") {
      tx = headL - SAY_GAP - sayW;
      ty = Math.max(b.minY, mouthY + sayDy);
      ex = cheekL - 6;
    } else if (saySide === "right") {
      tx = headR + SAY_GAP;
      ty = Math.max(b.minY, mouthY + sayDy);
      ex = cheekR + 6;
    } else {
      ty = top - SAY_GAP - sayH;
      tx = Math.min(b.maxX - sayW, Math.max(sayMinX(ty, ty + sayH), headL - sayW * 0.55));
      ex = cheekL - 6;
    }
    // She turned so far that the card would run into the copy column or off the hero: it stays where it is, still
    // readable, and only the leader follows her; if her head comes under it, it goes.
    if (!snap && (tx < sayMinX(ty, ty + sayH) - 2 || tx + sayW > b.maxX + 2 || ty < b.minY - 2)) {
      tx = say.x;
      ty = say.y;
      const overHead = tx < headR && tx + sayW > headL - 6 && ty < mouthY + 10 && ty + sayH > top;
      if (overHead) {
        delete sayEl!.dataset.show;
        return;
      }
    }
    if (snap || Number.isNaN(say.x)) {
      Object.assign(say, { x: tx, y: ty, ex, ey, vx: 0, vy: 0, vex: 0, vey: 0 });
    } else {
      const k = 90;
      const c = 2 * Math.sqrt(k);
      say.vx += (k * (tx - say.x) - c * say.vx) * dt;
      say.vy += (k * (ty - say.y) - c * say.vy) * dt;
      say.vex += (k * (ex - say.ex) - c * say.vex) * dt;
      say.vey += (k * (ey - say.ey) - c * say.vey) * dt;
      say.x += say.vx * dt;
      say.y += say.vy * dt;
      say.ex += say.vex * dt;
      say.ey += say.vey * dt;
    }
    const key = `${say.x.toFixed(1)},${say.y.toFixed(1)},${say.ex.toFixed(1)},${say.ey.toFixed(1)},${sayW},${sayH}`;
    if (key === lastSay) return;
    lastSay = key;
    sayEl!.dataset.placed = "";
    sayCard!.style.transform = `translate3d(${say.x.toFixed(1)}px, ${say.y.toFixed(1)}px, 0)`;
    sayDot!.style.transform = `translate3d(${say.ex.toFixed(1)}px, ${say.ey.toFixed(1)}px, 0)`;
    // The leader: one curve out of the dot at her cheek to the card's edge, two thirds down (or to its foot, when the
    // card is above her). It starts at the dot so it draws outwards, as if she said it.
    const f = (v: number) => v.toFixed(1);
    if (saySide === "top") {
      const sx = Math.min(say.x + sayW * 0.5, headL - 10);
      const sy = say.y + sayH + 4;
      sayPath!.setAttribute("d", `M${f(say.ex)} ${f(say.ey)}C${f(say.ex - 18)} ${f(say.ey)} ${f(sx)} ${f(sy + (say.ey - sy) * 0.6)} ${f(sx)} ${f(sy)}`);
    } else {
      const dir = saySide === "left" ? 1 : -1;
      const sx = saySide === "left" ? say.x + sayW + 6 : say.x - 6;
      const sy = say.y + sayH * 0.64;
      const bend = Math.max(14, Math.abs(say.ex - sx) * 0.45);
      sayPath!.setAttribute("d", `M${f(say.ex)} ${f(say.ey)}C${f(say.ex - dir * bend)} ${f(say.ey)} ${f(sx + dir * bend)} ${f(sy)} ${f(sx)} ${f(sy)}`);
    }
  }

  /** The loop runs while the hero is in view in a shown tab, unless it is resting (`parked`). */
  function update() {
    const on = active && !parked;
    if (on === running) return;
    running = on;
    if (on) {
      last = 0;
      raf = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(raf);
    }
  }
  function setActive(on: boolean) {
    active = on;
    update();
  }
  function wake() {
    quiet = 0;
    if (!parked) return;
    parked = false;
    update();
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        visible = e.intersectionRatio >= t.intro.visible;
        if (visible && !visibleAt) visibleAt = performance.now();
        setActive(e.isIntersecting && !document.hidden);
      }
    },
    { threshold: [0, t.intro.visible] },
  );
  io.observe(o.hero);
  const onVisibility = () => {
    if (document.hidden) setActive(false);
    else {
      const r = o.hero.getBoundingClientRect();
      setActive(r.bottom > 0 && r.top < window.innerHeight);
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
        return { residentMB: +(store.residentBytes / 1048576).toFixed(1), version: store.version, ...store.stats };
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
      wake();
      if (!running) {
        palT = 1;
        renderer.setPalette(palTo);
        dirty = true;
      }
    },
    invalidate() {
      rects = null;
      wake();
    },
    dispose() {
      setActive(false);
      offPoke();
      o.hero.removeEventListener("focusin", onKey);
      o.hero.removeEventListener("keydown", onKey);
      io.disconnect();
      ro.disconnect();
      sayRo?.disconnect();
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
