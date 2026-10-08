/**
 * Attention: turns what the visitor is doing into a frame position and moves the head there on a critically
 * damped spring. No DOM here: the stage feeds it numbers and draws whatever position it reports.
 */

export type TablePoint = { y: number; frame: number };

export type GazeMotion = {
  stiffness: number;
  idleAfterMs: number;
  patrolPeriodMs: number;
  patrolAmplitude: number;
  nodDepth: number;
  nodMs: number;
  /** Device tilt offset at most, as a fraction of the range. */
  tiltRange: number;
};

export type GazeSource = "script" | "target" | "pointer" | "scroll" | "hold" | "patrol";

export type Direction = "up-to-down" | "down-to-up";

/** Hero-relative geometry, in CSS pixels. `table` overrides the derived one (y as fractions of the hero height). */
export type GazeGeometry = {
  /** The hero's top in document coordinates. */
  heroTop: number;
  heroHeight: number;
  viewportHeight: number;
  /** The eye line on the neutral frame, relative to the hero's top. */
  eyeY: number;
  table?: readonly TablePoint[] | null;
  /** Touch layouts: the scroll range (document px of scrollY) over which the head goes from `scrollFrom` to the last frame. */
  scrollStart?: number;
  scrollEnd?: number;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The default calibration: hero top → first frame, the eye line → neutral, hero bottom → last frame. */
export function buildTable(o: { height: number; eyeY: number; neutral: number; count: number }): TablePoint[] {
  const eye = clamp(o.eyeY, 1, Math.max(2, o.height - 1));
  return [
    { y: 0, frame: 0 },
    { y: eye, frame: o.neutral },
    { y: o.height, frame: o.count - 1 },
  ];
}

/** Piecewise-linear lookup, clamped to the table's ends. */
export function mapY(table: readonly TablePoint[], y: number): number {
  if (!table.length) return 0;
  if (y <= table[0].y) return table[0].frame;
  for (let i = 1; i < table.length; i++) {
    const a = table[i - 1];
    const b = table[i];
    if (y <= b.y) {
      const span = b.y - a.y;
      return span <= 0 ? b.frame : a.frame + ((y - a.y) / span) * (b.frame - a.frame);
    }
  }
  return table[table.length - 1].frame;
}

export type SpringState = { x: number; v: number };

/**
 * One exact step of a critically damped spring (damping = 2·√k), stable for any dt. It may not cross the bounds:
 * reaching one stops it there.
 */
export function springStep(s: SpringState, target: number, k: number, dt: number, lo: number, hi: number): SpringState {
  const w = Math.sqrt(k);
  const d0 = s.x - target;
  const c = s.v + w * d0;
  const e = Math.exp(-w * dt);
  let x = target + (d0 + c * dt) * e;
  let v = (s.v - w * c * dt) * e;
  if (x <= lo) {
    x = lo;
    v = Math.max(0, v);
  } else if (x >= hi) {
    x = hi;
    v = Math.min(0, v);
  }
  return { x, v };
}

export type GazeInputs = {
  script: number | null;
  target: number | null;
  pointer: number | null;
  scroll: number | null;
  /** Where the last live input left the head: kept until the idle patrol takes over. */
  hold: number | null;
  idle: boolean;
  patrol: number;
};

/**
 * Highest priority wins: a running script, a hovered or focused element, the pointer, scrolling, the idle patrol.
 * When the pointer leaves before the hero goes idle, the head stays where it was looking.
 */
export function resolveTarget(i: GazeInputs): { source: GazeSource; frame: number } {
  if (i.script !== null) return { source: "script", frame: i.script };
  if (i.target !== null) return { source: "target", frame: i.target };
  if (i.idle) return { source: "patrol", frame: i.patrol };
  if (i.pointer !== null) return { source: "pointer", frame: i.pointer };
  if (i.scroll !== null) return { source: "scroll", frame: i.scroll };
  if (i.hold !== null) return { source: "hold", frame: i.hold };
  return { source: "patrol", frame: i.patrol };
}

export type Keyframe = { at: number; frame: number };

/**
 * An approving nod from `from`: down by `depth` of the range, a little past the start on the way up, then back.
 * "Down" is a higher index unless the frames run down-to-up. The nod moves to where it has room for its full depth.
 */
export function nodKeyframes(o: { from: number; count: number; depth: number; ms: number; direction: Direction }): Keyframe[] {
  const range = o.count - 1;
  const sign = o.direction === "up-to-down" ? 1 : -1;
  const down = o.depth * range;
  const back = 0.04 * range;
  const base = sign > 0 ? clamp(o.from, back, range - down) : clamp(o.from, down, range - back);
  return [
    { at: 0, frame: base + sign * down },
    { at: Math.round(o.ms * 0.42), frame: base - sign * back },
    { at: Math.round(o.ms * 0.72), frame: o.from },
  ];
}

type Script = { keys: Keyframe[]; start: number; end: number; stiffness: number; done: () => void };

export type GazeControllerOptions = {
  count: number;
  neutral: number;
  start?: number;
  direction: Direction;
  motion: GazeMotion;
  /** "pointer" on hover devices, "touch" where scrolling and taps steer the head. */
  mode: "pointer" | "touch";
  /** Mobile: where scrolling starts, as a fraction of the range (the end is the last frame). */
  scrollFrom?: number;
  onUpdate: (position: number, velocity: number, source: GazeSource) => void;
  now?: () => number;
  requestFrame?: (cb: (t: number) => void) => number;
  cancelFrame?: (id: number) => void;
};

export class GazeController {
  position: number;
  velocity = 0;
  source: GazeSource = "patrol";

  private readonly o: Required<Omit<GazeControllerOptions, "start" | "scrollFrom">> & { scrollFrom: number };
  private geometry: GazeGeometry | null = null;
  private table: TablePoint[] = [];
  private pointerClientY: number | null = null;
  private scrollY = 0;
  private tilt = 0;
  private readonly targets = new Map<string, number>();
  private script: Script | null = null;
  private lastInput: number;
  private hold: number | null = null;
  private idleSince = 0;
  private wasIdle = false;
  private active = false;
  private raf = 0;
  private lastT = 0;
  private disposed = false;

  constructor(options: GazeControllerOptions) {
    const now = options.now ?? (() => performance.now());
    this.o = {
      requestFrame: (cb) => requestAnimationFrame(cb),
      cancelFrame: (id) => cancelAnimationFrame(id),
      ...options,
      now,
      scrollFrom: options.scrollFrom ?? options.neutral / Math.max(1, options.count - 1),
    };
    this.position = clamp(options.start ?? options.neutral, 0, options.count - 1);
    this.lastInput = now();
  }

  get range(): number {
    return this.o.count - 1;
  }

  setMode(mode: "pointer" | "touch"): void {
    this.o.mode = mode;
  }

  setGeometry(g: GazeGeometry): void {
    this.geometry = g;
    this.table = g.table?.length
      ? g.table.map((p) => ({ y: p.y * g.heroHeight, frame: p.frame }))
      : buildTable({ height: g.heroHeight, eyeY: g.eyeY, neutral: this.o.neutral, count: this.o.count });
  }

  /** The frame the head would look at for a hero-relative y. */
  frameFor(heroY: number): number {
    return mapY(this.table, heroY);
  }

  setPointer(clientY: number | null): void {
    this.pointerClientY = clientY;
    if (clientY !== null) this.markInput();
  }

  setScroll(scrollY: number, isInput = true): void {
    this.scrollY = scrollY;
    if (isInput && this.o.mode === "touch") this.markInput();
  }

  /** -1…1 from device tilt; scaled to `tiltRange` of the range and added on touch layouts. */
  setTilt(amount: number): void {
    this.tilt = clamp(amount, -1, 1);
  }

  /** An element is hovered, focused or tapped: look at its hero-relative vertical centre. */
  setTarget(id: string, heroY: number): void {
    this.targets.delete(id);
    this.targets.set(id, heroY);
    this.markInput();
  }

  clearTarget(id: string): void {
    if (this.targets.delete(id)) this.markInput();
  }

  markInput(): void {
    this.lastInput = this.o.now();
  }

  /** Takes over the target for a moment (the intro, a nod). Resolves when it lets go. */
  play(keys: Keyframe[], opts: { stiffness?: number; holdMs?: number } = {}): Promise<void> {
    this.script?.done();
    return new Promise((resolve) => {
      const start = this.o.now();
      const last = keys.length ? keys[keys.length - 1].at : 0;
      this.script = {
        keys,
        start,
        end: start + last + (opts.holdMs ?? 260),
        stiffness: opts.stiffness ?? this.o.motion.stiffness,
        done: resolve,
      };
      this.wake();
    });
  }

  nod(): Promise<void> {
    const m = this.o.motion;
    return this.play(
      nodKeyframes({ from: this.position, count: this.o.count, depth: m.nodDepth, ms: m.nodMs, direction: this.o.direction }),
      { stiffness: m.stiffness * 3.2, holdMs: Math.round(m.nodMs * 0.28) },
    );
  }

  /** Visible and in a visible tab: run the loop. Otherwise stop it completely. */
  setActive(active: boolean): void {
    if (this.disposed || active === this.active) return;
    this.active = active;
    if (active) {
      this.lastT = 0;
      this.wake();
    } else if (this.raf) {
      this.o.cancelFrame(this.raf);
      this.raf = 0;
    }
  }

  dispose(): void {
    this.setActive(false);
    this.disposed = true;
    this.script?.done();
    this.script = null;
    this.targets.clear();
  }

  /** What the head should look at right now. */
  currentTarget(now = this.o.now()): { source: GazeSource; frame: number } {
    const m = this.o.motion;
    const range = this.range;
    let script: number | null = null;
    if (this.script) {
      if (now >= this.script.end) {
        const done = this.script.done;
        this.script = null;
        done();
      } else {
        const elapsed = now - this.script.start;
        let frame = this.script.keys[0]?.frame ?? this.position;
        for (const k of this.script.keys) if (elapsed >= k.at) frame = k.frame;
        script = frame;
      }
    }

    let target: number | null = null;
    if (this.targets.size) target = this.frameFor([...this.targets.values()].at(-1)!);

    const g = this.geometry;
    let pointer: number | null = null;
    if (this.o.mode === "pointer" && g && this.pointerClientY !== null) {
      pointer = this.frameFor(this.pointerClientY + this.scrollY - g.heroTop);
    }

    let scroll: number | null = null;
    if (this.o.mode === "touch" && g) {
      const startY = g.scrollStart ?? g.heroTop;
      const endY = g.scrollEnd ?? g.heroTop + Math.max(g.heroHeight - g.viewportHeight, g.heroHeight * 0.5);
      const p = clamp((this.scrollY - startY) / Math.max(1, endY - startY), 0, 1);
      scroll = this.o.scrollFrom * range + p * (range - this.o.scrollFrom * range);
    }

    const idle = now - this.lastInput > m.idleAfterMs && !this.targets.size;
    if (idle && !this.wasIdle) this.idleSince = now;
    this.wasIdle = idle;
    const centre = this.o.mode === "touch" && scroll !== null ? scroll : this.o.neutral;
    const swing = m.patrolAmplitude * range * Math.sin((2 * Math.PI * (now - this.idleSince)) / m.patrolPeriodMs);
    const patrol = clamp(centre + swing, 0, range);

    const resolved = resolveTarget({ script, target, pointer, scroll, hold: this.hold, idle, patrol });
    if (resolved.source === "pointer" || resolved.source === "target" || resolved.source === "scroll") this.hold = resolved.frame;
    // Tilt nudges whatever the touch layout is looking at, except scripted moves.
    if (this.o.mode === "touch" && resolved.source !== "script") {
      resolved.frame = clamp(resolved.frame + this.tilt * m.tiltRange * range, 0, range);
    }
    return resolved;
  }

  /** One tick of the loop (exposed for tests). */
  step(now: number): void {
    const dt = this.lastT ? Math.min(0.064, Math.max(0, (now - this.lastT) / 1000)) : 1 / 60;
    this.lastT = now;
    const { source, frame } = this.currentTarget(now);
    const k = source === "script" && this.script ? this.script.stiffness : this.o.motion.stiffness;
    const next = springStep({ x: this.position, v: this.velocity }, frame, k, dt, 0, this.range);
    this.position = next.x;
    this.velocity = next.v;
    this.source = source;
    this.o.onUpdate(this.position, this.velocity, source);
  }

  private wake() {
    if (!this.active || this.raf || this.disposed) return;
    const loop = (t: number) => {
      this.raf = 0;
      if (!this.active) return;
      this.step(t);
      this.raf = this.o.requestFrame(loop);
    };
    this.raf = this.o.requestFrame(loop);
  }
}
