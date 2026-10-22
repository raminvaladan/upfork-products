// The clip graph. Maple is always somewhere on one of three clips (in source frame numbers) and moves only along
// them: she plays `lower` once, crossfades into the gaze axis, and from then on lives on one track: the gaze axis
// and `rise` (the lift into the smile) end to end, where the axis's last frame is rise's first. One spring with a
// top acceleration moves her along it, so a look, a smile and the way back down all start and end gently and pass
// the junction between the clips without stopping. Nothing ever jumps. Time-stepped and free of the DOM, so the
// tests can drive it frame by frame.

import { springSettled, stepSpring, type SpringState } from "./spring";
import type { ClipName } from "./types";

export type MapleState = "idle" | "looking" | "smiling" | "transit";

/** What she should be doing. `look` points at an axis position; `tween` moves there on a fixed, eased timing. */
export type Goal =
  | { kind: "idle" }
  | { kind: "look"; s: number }
  | { kind: "tween"; s: number; duration: number; id: number }
  | { kind: "smile" };

export interface FrameRef {
  clip: ClipName;
  /** Source frame number, fractional. */
  s: number;
}

/** What to draw: one position, or two crossfaded (`mix` of b over a). */
export interface DrawSpec {
  a: FrameRef;
  b?: FrameRef;
  mix: number;
}

export interface ControllerOptions {
  clips: Record<ClipName, { from: number; to: number }>;
  /** The axis frame `lower` crossfades into. */
  junction: number;
  /** Source frames per second at 1×. */
  fps: number;
  junctionFrames: number;
  /** `lower`'s average speed (× fps); it eases in and out. */
  lowerSpeed: number;
  /** Top speeds on `rise`, up into the smile and back down (× fps). */
  riseSpeed: number;
  riseReverseSpeed: number;
  /** On her way to the smile she turns along the axis this many times her looking speed: a pick answers at once. */
  smileTurn: number;
  /** The track's spring: stiffness, top speed on the axis (source frames/s) and top acceleration (frames/s²). */
  spring: { k: number; maxSpeed: number; maxAccel: number };
  nod: { frames: number; ms: number };
}

type Segment =
  | { type: "idle" }
  | { type: "lower"; t: number }
  | { type: "junction"; t: number }
  | { type: "track"; spring: SpringState; tween: null | { id: number; from: number; to: number; t: number; duration: number } }
  | { type: "nod"; t: number };

export type ControllerEvent = "smiled" | "looking";

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeInOutSine = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

export class MapleController {
  private seg: Segment = { type: "idle" };
  private goal: Goal = { kind: "idle" };
  private nodWanted = false;
  private tweenDone: number | null = null;
  private onAxis = false;
  private atSmile = false;
  private readonly o: ControllerOptions;
  private listener: ((e: ControllerEvent) => void) | null = null;

  constructor(options: ControllerOptions) {
    this.o = options;
  }

  /** Called when she arrives at the smile, or back on the axis. */
  onEvent(fn: ((e: ControllerEvent) => void) | null): void {
    this.listener = fn;
  }

  /** The track's ends: the axis's first frame, and the smile (rise's last frame, in track units). */
  private get trackFrom(): number {
    return this.o.clips.axis.from;
  }
  private get trackTo(): number {
    const c = this.o.clips;
    return c.axis.to + (c.rise.to - c.rise.from);
  }

  get state(): MapleState {
    switch (this.seg.type) {
      case "idle":
        return "idle";
      case "nod":
        return "smiling";
      case "track": {
        const u = this.seg.spring.x;
        if (u <= this.o.clips.axis.to + 1e-6) return "looking";
        if (this.goal.kind === "smile" && springSettled(this.seg.spring, this.trackTo)) return "smiling";
        return "transit";
      }
      default:
        return "transit";
    }
  }

  /** The segment's name, for tests and the debug overlay. */
  get segment(): Segment["type"] {
    return this.seg.type;
  }

  get currentGoal(): Goal {
    return this.goal;
  }

  /** The id of the last tween that reached its end. */
  get finishedTween(): number | null {
    return this.tweenDone;
  }

  /** Where she is now. */
  get position(): FrameRef {
    const c = this.o.clips;
    switch (this.seg.type) {
      case "idle":
        return { clip: "lower", s: c.lower.from };
      case "lower":
        return { clip: "lower", s: c.lower.from + (c.lower.to - c.lower.from) * easeInOutSine(this.seg.t) };
      case "junction":
        return this.seg.t < 0.5 ? { clip: "lower", s: c.lower.to } : { clip: "axis", s: this.o.junction };
      case "track":
        return this.onTrack(this.seg.spring.x);
      case "nod":
        return { clip: "rise", s: this.nodS(this.seg.t) };
    }
  }

  /** The clips she may need next, most urgent first (the frame store keeps these decoded). */
  get route(): ClipName[] {
    switch (this.seg.type) {
      case "idle":
      case "lower":
        return ["lower", "axis", "rise"];
      case "junction":
        return ["axis", "lower", "rise"];
      case "track":
        return this.seg.spring.x <= this.o.clips.axis.to ? ["axis", "rise"] : ["rise", "axis"];
      default:
        return ["rise", "axis"];
    }
  }

  setGoal(goal: Goal): void {
    this.goal = goal;
  }

  /** A small nod while smiling: `rise` back a few frames and forward again. Ignored unless she is smiling. */
  nod(): void {
    this.nodWanted = true;
  }

  /** Jumps straight to the smile: only for reduced motion and tests, never during normal play. */
  snapToSmile(): void {
    this.seg = { type: "track", spring: { x: this.trackTo, v: 0 }, tween: null };
    this.goal = { kind: "smile" };
    this.onAxis = false;
    this.atSmile = true;
  }

  update(dt: number): DrawSpec {
    const o = this.o;
    const c = o.clips;
    const goal = this.goal;
    const seg = this.seg;

    switch (seg.type) {
      case "idle": {
        if (goal.kind !== "idle") this.seg = { type: "lower", t: 0 };
        break;
      }
      case "lower": {
        // Once started, the head-lowering always plays through: it is the only way down to the axis. It eases in
        // from the still pose and out into the crossfade.
        seg.t += dt / ((c.lower.to - c.lower.from) / (o.lowerSpeed * o.fps));
        if (seg.t >= 1) this.seg = { type: "junction", t: 0 };
        break;
      }
      case "junction": {
        seg.t += dt / (o.junctionFrames / o.fps);
        if (seg.t >= 1) {
          this.seg = { type: "track", spring: { x: o.junction, v: 0 }, tween: null };
          this.arriveOnAxis();
        }
        break;
      }
      case "track": {
        const before = seg.spring.x;
        if (goal.kind === "tween") {
          if (!seg.tween || seg.tween.id !== goal.id) {
            seg.tween = { id: goal.id, from: seg.spring.x, to: this.clampAxis(goal.s), t: 0, duration: Math.max(0.05, goal.duration) };
          }
          const tw = seg.tween;
          tw.t = Math.min(1, tw.t + dt / tw.duration);
          const x = tw.from + (tw.to - tw.from) * easeInOut(tw.t);
          if (tw.t >= 1) this.tweenDone = tw.id;
          // Velocity is kept so a take-over by the spring continues the motion instead of stopping it dead.
          seg.spring = { x, v: dt > 0 ? (x - seg.spring.x) / dt : 0 };
        } else {
          seg.tween = null;
          const target = goal.kind === "smile" ? this.trackTo : goal.kind === "look" ? this.clampAxis(goal.s) : seg.spring.x;
          seg.spring = stepSpring(seg.spring, target, dt, {
            k: o.spring.k,
            maxSpeed: (x, dir) => this.topSpeed(x, dir),
            maxAccel: o.spring.maxAccel,
            min: this.trackFrom,
            max: this.trackTo,
          });
        }
        const u = seg.spring.x;
        if (u <= c.axis.to && before > c.axis.to) this.arriveOnAxis();
        if (u > c.axis.to) this.onAxis = false;
        const settled = goal.kind === "smile" && springSettled(seg.spring, this.trackTo);
        if (settled && !this.atSmile) {
          this.atSmile = true;
          this.emit("smiled");
        } else if (u < this.trackTo - 1) this.atSmile = false;
        if (settled && this.nodWanted) this.seg = { type: "nod", t: 0 };
        break;
      }
      case "nod": {
        if (goal.kind === "look" || goal.kind === "tween") {
          // Leaving mid-nod: carry on down from where the nod is.
          this.seg = { type: "track", spring: { x: this.toTrack(this.nodS(seg.t)), v: 0 }, tween: null };
          break;
        }
        seg.t += dt / (o.nod.ms / 1000);
        if (seg.t >= 1) this.seg = { type: "track", spring: { x: this.trackTo, v: 0 }, tween: null };
        break;
      }
    }
    this.nodWanted = false;
    return this.draw();
  }

  draw(): DrawSpec {
    if (this.seg.type === "junction") {
      const c = this.o.clips;
      const t = this.seg.t;
      // Smoothstep: the crossfade starts and ends gently.
      return { a: { clip: "lower", s: c.lower.to }, b: { clip: "axis", s: this.o.junction }, mix: t * t * (3 - 2 * t) };
    }
    return { a: this.position, mix: 0 };
  }

  /** Top speed at track position `x`: the axis's own, or rise's (slower up, quicker down), eased across the junction. */
  private topSpeed(x: number, dir: number): number {
    const o = this.o;
    const rise = (dir >= 0 ? o.riseSpeed : o.riseReverseSpeed) * o.fps;
    const axis = o.spring.maxSpeed * (this.goal.kind === "smile" ? o.smileTurn : 1);
    // The change is spread over the 14 axis frames before the junction, so braking to rise's speed is gentle.
    const j = o.clips.axis.to;
    const t = Math.min(1, Math.max(0, (x - (j - 14)) / 14));
    return axis + (rise - axis) * t * t * (3 - 2 * t);
  }

  private onTrack(u: number): FrameRef {
    const c = this.o.clips;
    return u <= c.axis.to ? { clip: "axis", s: u } : { clip: "rise", s: c.rise.from + (u - c.axis.to) };
  }

  private toTrack(riseS: number): number {
    const c = this.o.clips;
    return c.axis.to + (riseS - c.rise.from);
  }

  private arriveOnAxis() {
    if (this.onAxis) return;
    this.onAxis = true;
    this.emit("looking");
  }

  private nodS(t: number): number {
    return this.o.clips.rise.to - this.o.nod.frames * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
  }

  private clampAxis(s: number): number {
    const a = this.o.clips.axis;
    return Math.min(a.to, Math.max(a.from, s));
  }

  private emit(e: ControllerEvent) {
    this.listener?.(e);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Scripts: the intro and the approval, as steps the controller works through.

export interface ScriptStep {
  goal: Goal;
  /** When the step ends: after `seconds`, when its tween lands, or when she is smiling. */
  until: "time" | "tween" | "smiled";
  seconds?: number;
  /** Fired when the step ends. */
  event?: string;
  /** Nod before the step (approval while already smiling). */
  nod?: boolean;
}

export class ScriptRunner {
  private i = 0;
  private t = 0;
  private started = false;
  done = false;

  constructor(
    readonly name: string,
    private readonly steps: ScriptStep[],
    /** What may take over: any guest input (the intro), or only a plate the guest points at (an approval). */
    readonly yieldsTo: "guest" | "hover",
    private readonly onEvent: (event: string) => void = () => {},
  ) {}

  /** The goal for this frame, or null once the script has finished. */
  update(dt: number, c: MapleController): Goal | null {
    if (this.done) return null;
    let step = this.steps[this.i];
    if (!this.started) {
      this.started = true;
      if (step.nod) c.nod();
    }
    this.t += dt;
    const finished =
      step.until === "time"
        ? this.t >= (step.seconds ?? 0)
        : step.until === "tween"
          ? step.goal.kind === "tween" && c.finishedTween === step.goal.id
          : c.state === "smiling";
    if (finished) {
      if (step.event) this.onEvent(step.event);
      this.i++;
      this.t = 0;
      if (this.i >= this.steps.length) {
        this.done = true;
        return null;
      }
      step = this.steps[this.i];
      if (step.nod) c.nod();
    }
    return step.goal;
  }
}

let tweenIds = 1;

/** The intro: a beat of stillness, down to the board, a scan to the far left, back, and up into the smile. */
export function introScript(
  t: { idle: number; scanLeft: number; scanBack: number },
  axis: { from: number; to: number },
  onEvent: (e: string) => void,
): ScriptRunner {
  return new ScriptRunner(
    "intro",
    [
      { goal: { kind: "idle" }, until: "time", seconds: t.idle },
      { goal: { kind: "tween", s: axis.from, duration: t.scanLeft, id: tweenIds++ }, until: "tween" },
      { goal: { kind: "tween", s: axis.to, duration: t.scanBack, id: tweenIds++ }, until: "tween" },
      { goal: { kind: "smile" }, until: "smiled", event: "intro" },
    ],
    "guest",
    onEvent,
  );
}

/**
 * An approval: up into the smile (or a nod when she is already smiling) and the line, which she starts saying as her
 * head starts to lift, then a held smile.
 */
export function approvalScript(alreadySmiling: boolean, hold: number, onEvent: (e: string) => void): ScriptRunner {
  const steps: ScriptStep[] = alreadySmiling
    ? [
        { goal: { kind: "smile" }, until: "time", seconds: 0, event: "approved", nod: true },
        { goal: { kind: "smile" }, until: "time", seconds: hold },
      ]
    : [
        { goal: { kind: "smile" }, until: "time", seconds: 0.35, event: "approved" },
        { goal: { kind: "smile" }, until: "smiled" },
        { goal: { kind: "smile" }, until: "time", seconds: hold },
      ];
  return new ScriptRunner("approval", steps, "hover", onEvent);
}

// ---------------------------------------------------------------------------------------------------------------
// Input priority

export interface Point2 {
  x: number;
  y: number;
}

export interface InputSnapshot {
  /** ms */
  now: number;
  /** The running script's goal, if any (already null when finished). */
  script: { goal: Goal; yieldsTo: "guest" | "hover" } | null;
  /** A plate under the pointer or keyboard focus (`plate`), or the selected plate while the doneness card is in use (`card`). */
  gazeTarget: { point: Point2; kind: "plate" | "card" } | null;
  /** The mouse, and which part of the hero it is over. */
  pointer: { x: number; y: number; zone: "board" | "above" | "outside" } | null;
  /** When the pointer entered its current zone (ms). */
  zoneSince: number;
  /** Touch: the snapped or selected plate, and the last touch (ms). */
  touch: { target: Point2 | null; lastAt: number } | null;
  /** The plates' centre line on the page, px. */
  boardY: number;
  /** Has the intro run (or been skipped)? Before it, nothing but guest input on the board wakes her. */
  introDone: boolean;
}

export interface ResolveOptions {
  dwellMs: number;
  touchIdleMs: number;
  /** Page point → axis position (source frame). */
  toAxis: (p: Point2) => number;
}

/**
 * Who gets Maple's attention, highest first: a running script; a plate pointed at or focused (or the selected one
 * while the doneness card is in use); the pointer over the board; the pointer above the board or gone for the dwell
 * time → smile; on touch, the snapped plate, then a smile after the idle time. With nothing at all, she smiles.
 */
export function resolveGoal(input: InputSnapshot, previous: Goal, o: ResolveOptions): Goal {
  const look = (p: Point2): Goal => ({ kind: "look", s: o.toAxis(p) });
  const guestOnBoard =
    Boolean(input.gazeTarget) ||
    input.pointer?.zone === "board" ||
    Boolean(input.touch?.target && input.now - input.touch.lastAt < o.touchIdleMs);

  if (input.script) {
    const takesOver =
      input.script.yieldsTo === "guest" ? guestOnBoard : input.gazeTarget?.kind === "plate";
    if (!takesOver) return input.script.goal;
  }
  if (input.gazeTarget) return look(input.gazeTarget.point);
  if (input.pointer?.zone === "board") return look({ x: input.pointer.x, y: input.boardY });
  if (input.touch) {
    if (input.touch.target && input.now - input.touch.lastAt < o.touchIdleMs) return look(input.touch.target);
    return input.introDone ? { kind: "smile" } : previous;
  }
  if (input.pointer && input.now - input.zoneSince < o.dwellMs && previous.kind !== "idle") return previous;
  return input.introDone ? { kind: "smile" } : previous;
}
