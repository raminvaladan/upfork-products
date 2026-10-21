// The clip graph. Maple is always somewhere on one of three clips (in source frame numbers) and moves only along
// them: she plays `lower` once, crossfades into the gaze axis, springs along the axis, and lifts into the smile on
// `rise` (or lowers out of it by playing `rise` backwards). Every route continues or reverses from where she is;
// nothing ever jumps. Time-stepped and free of the DOM, so the tests can drive it frame by frame.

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
  lowerSpeed: number;
  riseSpeed: number;
  riseReverseSpeed: number;
  spring: { k: number; maxSpeed: number };
  fastSpring: { k: number; maxSpeed: number };
  nod: { frames: number; ms: number };
}

type Segment =
  | { type: "idle" }
  | { type: "lower"; s: number }
  | { type: "junction"; t: number }
  | { type: "axis"; spring: SpringState; tween: null | { id: number; from: number; to: number; t: number; duration: number } }
  | { type: "rise"; s: number; dir: 1 | -1 }
  | { type: "smile" }
  | { type: "nod"; t: number };

export type ControllerEvent = "smiled" | "looking";

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class MapleController {
  private seg: Segment = { type: "idle" };
  private goal: Goal = { kind: "idle" };
  private nodWanted = false;
  private tweenDone: number | null = null;
  private readonly o: ControllerOptions;
  private listener: ((e: ControllerEvent) => void) | null = null;

  constructor(options: ControllerOptions) {
    this.o = options;
  }

  /** Called when she arrives at the smile, or back on the axis. */
  onEvent(fn: ((e: ControllerEvent) => void) | null): void {
    this.listener = fn;
  }

  get state(): MapleState {
    switch (this.seg.type) {
      case "idle":
        return "idle";
      case "axis":
        return "looking";
      case "smile":
        return "smiling";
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
        return { clip: "lower", s: this.seg.s };
      case "junction":
        return this.seg.t < 0.5 ? { clip: "lower", s: c.lower.to } : { clip: "axis", s: this.o.junction };
      case "axis":
        return { clip: "axis", s: this.seg.spring.x };
      case "rise":
        return { clip: "rise", s: this.seg.s };
      case "smile":
        return { clip: "rise", s: c.rise.to };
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
      case "axis":
        return ["axis", "rise"];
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
    this.seg = { type: "smile" };
    this.goal = { kind: "smile" };
  }

  update(dt: number): DrawSpec {
    const o = this.o;
    const c = o.clips;
    const goal = this.goal;
    const wantsSmile = goal.kind === "smile";
    const wantsAxis = goal.kind === "look" || goal.kind === "tween";
    const seg = this.seg;

    switch (seg.type) {
      case "idle": {
        if (goal.kind !== "idle") this.seg = { type: "lower", s: c.lower.from };
        break;
      }
      case "lower": {
        // Once started, the head-lowering always plays through: it is the only way down to the axis.
        seg.s += o.lowerSpeed * o.fps * dt;
        if (seg.s >= c.lower.to) this.seg = { type: "junction", t: 0 };
        break;
      }
      case "junction": {
        seg.t += dt / (o.junctionFrames / o.fps);
        if (seg.t >= 1) {
          this.seg = { type: "axis", spring: { x: o.junction, v: 0 }, tween: null };
          this.emit("looking");
        }
        break;
      }
      case "axis": {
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
          const fast = wantsSmile;
          const target = wantsSmile ? c.axis.to : goal.kind === "look" ? goal.s : seg.spring.x;
          const spec = fast ? o.fastSpring : o.spring;
          seg.spring = stepSpring(seg.spring, target, dt, { ...spec, min: c.axis.from, max: c.axis.to });
          if (wantsSmile && springSettled(seg.spring, c.axis.to)) {
            this.seg = { type: "rise", s: c.rise.from, dir: 1 };
          }
        }
        break;
      }
      case "rise": {
        // Forward towards the smile, backward towards the axis: the goal decides, so a change mid-way reverses it.
        if (wantsSmile || goal.kind === "idle") seg.dir = 1;
        else if (wantsAxis) seg.dir = -1;
        const speed = seg.dir > 0 ? o.riseSpeed : o.riseReverseSpeed;
        seg.s += seg.dir * speed * o.fps * dt;
        if (seg.s >= c.rise.to) {
          this.seg = { type: "smile" };
          this.emit("smiled");
        } else if (seg.s <= c.rise.from) {
          this.seg = { type: "axis", spring: { x: c.axis.to, v: 0 }, tween: null };
          this.emit("looking");
        }
        break;
      }
      case "smile": {
        if (wantsAxis) this.seg = { type: "rise", s: c.rise.to, dir: -1 };
        else if (this.nodWanted) this.seg = { type: "nod", t: 0 };
        break;
      }
      case "nod": {
        if (wantsAxis) {
          // Leaving mid-nod: carry on down from where the nod is.
          this.seg = { type: "rise", s: this.nodS(seg.t), dir: -1 };
          break;
        }
        seg.t += dt / (o.nod.ms / 1000);
        if (seg.t >= 1) this.seg = { type: "smile" };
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

/** An approval: up into the smile (or a nod when she is already smiling), the line, then a held smile. */
export function approvalScript(alreadySmiling: boolean, hold: number, onEvent: (e: string) => void): ScriptRunner {
  const steps: ScriptStep[] = alreadySmiling
    ? [
        { goal: { kind: "smile" }, until: "time", seconds: 0, event: "approved", nod: true },
        { goal: { kind: "smile" }, until: "time", seconds: hold },
      ]
    : [
        { goal: { kind: "smile" }, until: "smiled", event: "approved" },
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
