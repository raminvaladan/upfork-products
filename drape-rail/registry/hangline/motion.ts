// The rail's motion: one critically damped spring on the rail position, a damped pendulum per piece, a soft
// spring per piece for the pointer's hover. No React here: the room asks for frames and writes transforms.
//
// A command mid-move only moves the target; position and speed carry on, so there is never a snap. While
// nothing moves, no animation frame runs.

export type MotionOptions = {
  count: number;
  /** an endless rail: after the last piece comes the first, and the queue never empties (polish) */
  loop?: boolean;
  /** spring stiffness of the rail position, as an angular frequency (rad/s) */
  omega?: number;
  reduced?: boolean;
  onFrame: (m: RailMotion) => void;
  /** called when the shown piece (the one nearest the front) changes */
  onIndex?: (index: number) => void;
  /** reduced motion: the room dips to the wall's tone, and calls jump() at the bottom of the dip */
  onDip?: (jump: () => void) => void;
  onSettle?: () => void;
};

const SWING_OMEGA = 9.2; // rad/s: settles in about 900 ms with this damping
const SWING_ZETA = 0.42;
const SWING_GAIN = 0.085; // degrees of lean per (index/s^2) of the rail's acceleration, before the spring
const SWING_MAX = 3; // degrees
const SWING_DELAY = 0.028; // s per place down the queue
const HOVER_OMEGA = 16;
/** Where an endless rail's seam lies, in steps behind the front: just past the left exit, where a leaving piece
 * is already gone (u < -0.5). Its other side, count - SEAM, lies past the far end, where a piece has taken the
 * wall's tone. So a piece that leaves at the left rejoins the rail in the depth behind the last one, and comes
 * forward out of the wall's tone: never two places, never seen jumping (polish, LESSONS 79). */
export const SEAM = 0.55;

/** u wrapped onto one turn of an endless rail: [-SEAM, count - SEAM). */
export function wrapU(u: number, count: number) {
  return ((((u + SEAM) % count) + count) % count) - SEAM;
}

export class RailMotion {
  pos: number;
  vel = 0;
  target: number;
  count: number;
  loop: boolean;
  swing: Float32Array; // degrees
  swingVel: Float32Array;
  hover: Float32Array; // 0..1 per piece
  hoverVel: Float32Array;
  hoverTarget: Float32Array;
  dragging = false;
  /** 0..1: the rest of the rail steps aside along the rail while a piece is open */
  aside = 0;
  asideVel = 0;
  asideTarget = 0;
  private omega: number;
  private raf = 0;
  private last = 0;
  private shown: number;
  private accHistory: { t: number; a: number }[] = [];
  private clock = 0; // seconds of simulated time
  manual = false; // review only: frames are advanced by hand
  reduced: boolean;
  private opts: MotionOptions;

  constructor(start: number, opts: MotionOptions) {
    this.opts = opts;
    this.count = opts.count;
    this.loop = !!opts.loop && opts.count > 2;
    this.pos = start;
    this.target = start;
    this.shown = start;
    this.omega = opts.omega ?? 7.6;
    this.reduced = !!opts.reduced;
    this.swing = new Float32Array(this.count);
    this.swingVel = new Float32Array(this.count);
    this.hover = new Float32Array(this.count);
    this.hoverVel = new Float32Array(this.count);
    this.hoverTarget = new Float32Array(this.count);
  }

  clamp(i: number) {
    return Math.max(0, Math.min(this.count - 1, i));
  }

  /** The piece at a rail position: on an endless rail, positions run on past the ends and wrap. */
  indexAt(p: number) {
    const i = Math.round(p);
    return this.loop ? ((i % this.count) + this.count) % this.count : this.clamp(i);
  }

  /** A piece's place along the rail: 0 at the front, 1 the first in the queue, negative leaving at the left. */
  uOf(i: number) {
    const u = i - this.pos;
    return this.loop ? wrapU(u, this.count) : u;
  }

  /** Move by n pieces from where the rail is heading (several steps chain into one move). */
  go(n: number) {
    this.moveTo(Math.round(this.target) + n);
  }

  /** Bring piece i to the front. On an endless rail by the shorter way round: End from the first piece is one
   * step back, not thirteen on. */
  goTo(i: number) {
    if (!this.loop) return this.moveTo(i);
    const cur = Math.round(this.target);
    let d = (((i - cur) % this.count) + this.count) % this.count;
    if (d > this.count / 2) d -= this.count;
    this.moveTo(cur + d);
  }

  /** Bring piece i to the front from where it hangs now: a tap on a queued piece moves the rail on by its place. */
  bring(i: number) {
    this.moveTo(Math.round(this.pos + this.uOf(i)));
  }

  private moveTo(i: number) {
    const t = this.loop ? Math.round(i) : this.clamp(Math.round(i));
    if (this.reduced) {
      if (t === this.target) return;
      this.target = t;
      const jump = () => {
        this.pos = this.target;
        this.vel = 0;
        this.emitIndex();
        this.opts.onFrame(this);
      };
      if (this.opts.onDip) this.opts.onDip(jump);
      else jump();
      return;
    }
    this.target = t;
    this.wake();
  }

  /** The pointer drags the rail: position follows it; speed is the pointer's. */
  drag(pos: number, vel: number) {
    this.dragging = true;
    if (this.loop) {
      this.pos = pos;
      this.vel = vel;
      this.target = Math.round(pos);
      this.emitIndex();
      this.wake();
      return;
    }
    const max = this.count - 1;
    // past either end the rail resists: it follows a third of the pointer, and never more than a third of a piece
    const over = pos < 0 ? pos : pos > max ? pos - max : 0;
    const give = Math.sign(over) * Math.min(0.33, Math.abs(over) * 0.33);
    this.pos = Math.max(0, Math.min(max, pos)) + give;
    this.vel = over ? 0 : vel;
    this.target = this.clamp(Math.round(this.pos));
    this.emitIndex();
    this.wake();
  }

  /** Release: a flick throws the rail on, and the spring lands it on a piece. */
  release(vel: number) {
    this.dragging = false;
    this.vel = vel;
    // a flick throws the rail on by its speed, but never more than three pieces past where the finger let go
    const throwTo = this.pos + Math.max(-3, Math.min(3, vel * 0.22));
    this.target = this.loop ? Math.round(throwTo) : this.clamp(Math.round(throwTo));
    this.wake();
  }

  setAside(on: boolean, instant = false) {
    this.asideTarget = on ? 1 : 0;
    if (instant || this.reduced) {
      this.aside = this.asideTarget;
      this.asideVel = 0;
      this.opts.onFrame(this);
      return;
    }
    this.wake();
  }

  setHover(i: number | null) {
    this.hoverTarget.fill(0);
    if (i != null && i >= 0 && i < this.count) this.hoverTarget[i] = 1;
    this.wake();
  }

  wake() {
    if (this.manual) return;
    if (this.raf) return;
    if (typeof requestAnimationFrame === "undefined") return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  get moving() {
    return this.raf !== 0;
  }

  private tick = (now: number) => {
    this.raf = 0;
    // review only: a filmstrip may slow the springs together with the page's CSS animations
    const scale = typeof window !== "undefined" ? ((window as unknown as { __hlTimeScale?: number }).__hlTimeScale ?? 1) : 1;
    // a long frame is cut to 50 ms so a stalled tab does not leap; a slowed review keeps CSS and springs in step
    const dt = (this.last ? Math.min(scale < 1 ? 1 : 0.05, (now - this.last) / 1000) : 1 / 60) * scale;
    this.last = now;
    const busy = this.advance(dt);
    this.opts.onFrame(this);
    if (busy) this.raf = requestAnimationFrame(this.tick);
    else this.opts.onSettle?.();
  };

  /** Review only: advance by dt seconds and paint, with no animation frame (filmstrips use it). */
  frame(dt: number): boolean {
    const busy = this.advance(dt);
    this.opts.onFrame(this);
    return busy;
  }

  /** Advance the simulation by dt seconds. Returns whether anything is still moving. */
  advance(dt: number): boolean {
    let busy = false;
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / steps;
    for (let s = 0; s < steps; s++) {
      this.clock += h;
      const prevVel = this.vel;
      if (!this.dragging) {
        const w = this.omega;
        const acc = w * w * (this.target - this.pos) - 2 * w * this.vel;
        this.vel += acc * h;
        this.pos += this.vel * h;
      }
      const a = (this.vel - prevVel) / h;
      this.accHistory.push({ t: this.clock, a });
      // pendulums, each pushed by the rail's acceleration a little later down the queue
      for (let i = 0; i < this.count; i++) {
        const u = this.uOf(i);
        const delay = Math.max(0, u) * SWING_DELAY;
        const drive = this.reduced ? 0 : this.accAt(this.clock - delay);
        const sw = this.swing[i];
        const sv = this.swingVel[i];
        const sa = -SWING_OMEGA * SWING_OMEGA * (sw + SWING_GAIN * drive) - 2 * SWING_ZETA * SWING_OMEGA * sv;
        this.swingVel[i] = sv + sa * h;
        this.swing[i] = Math.max(-3 * SWING_MAX, Math.min(3 * SWING_MAX, sw + this.swingVel[i] * h));
        const hv = this.hoverVel[i];
        const ha = HOVER_OMEGA * HOVER_OMEGA * (this.hoverTarget[i] - this.hover[i]) - 2 * HOVER_OMEGA * hv;
        this.hoverVel[i] = hv + ha * h;
        this.hover[i] += this.hoverVel[i] * h;
      }
    }
    // the queue stepping aside: a spring that lands in about half a second
    {
      const w = 9.5;
      let x = this.aside;
      let v = this.asideVel;
      for (let s = 0; s < steps; s++) {
        const a = w * w * (this.asideTarget - x) - 2 * w * v;
        v += a * h;
        x += v * h;
      }
      this.aside = x;
      this.asideVel = v;
      if (Math.abs(this.asideTarget - x) > 0.0008 || Math.abs(v) > 0.002) busy = true;
      else {
        this.aside = this.asideTarget;
        this.asideVel = 0;
      }
    }
    // keep about half a second of acceleration history
    const cut = this.clock - 0.6;
    while (this.accHistory.length > 2 && this.accHistory[0].t < cut) this.accHistory.shift();
    if (this.dragging) busy = true;
    if (Math.abs(this.target - this.pos) > 0.0006 || Math.abs(this.vel) > 0.0006) busy = true;
    else if (!this.dragging) {
      this.pos = this.target;
      this.vel = 0;
    }
    for (let i = 0; i < this.count; i++) {
      if (Math.abs(this.swing[i]) > 0.01 || Math.abs(this.swingVel[i]) > 0.05) busy = true;
      else {
        this.swing[i] = 0;
        this.swingVel[i] = 0;
      }
      if (Math.abs(this.hover[i] - this.hoverTarget[i]) > 0.002 || Math.abs(this.hoverVel[i]) > 0.01) busy = true;
      else {
        this.hover[i] = this.hoverTarget[i];
        this.hoverVel[i] = 0;
      }
    }
    this.emitIndex();
    return busy;
  }

  private accAt(t: number): number {
    const hist = this.accHistory;
    for (let k = hist.length - 1; k >= 0; k--) if (hist[k].t <= t) return hist[k].a;
    return 0;
  }

  private emitIndex() {
    const i = this.indexAt(this.pos);
    if (i !== this.shown) {
      this.shown = i;
      this.opts.onIndex?.(i);
    }
  }

  /** The swing as drawn: soft-limited to about 3 degrees, so a big push never shows a flat top. */
  swingOf(i: number) {
    return SWING_MAX * Math.tanh(this.swing[i] / SWING_MAX);
  }

  get shownIndex() {
    return this.shown;
  }
}
