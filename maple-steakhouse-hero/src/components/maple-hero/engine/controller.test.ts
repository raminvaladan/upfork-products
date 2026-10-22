import { describe, expect, it } from "vitest";
import {
  approvalScript,
  introScript,
  MapleController,
  resolveGoal,
  type ControllerOptions,
  type Goal,
  type InputSnapshot,
} from "./controller";

const OPTS: ControllerOptions = {
  clips: { lower: { from: 31, to: 91 }, axis: { from: 150, to: 229 }, rise: { from: 229, to: 301 } },
  junction: 200,
  fps: 24,
  junctionFrames: 4,
  lowerSpeed: 1.6,
  riseSpeed: 1.5,
  riseReverseSpeed: 2.2,
  smileTurn: 1,
  spring: { k: 120, maxSpeed: 70, maxAccel: 420 },
  nod: { frames: 10, ms: 500 },
};

const DT = 1 / 60;

/** Runs the controller until `done` (or `max` seconds) and returns every position it drew. */
function run(c: MapleController, seconds: number, done?: () => boolean) {
  const trail: { clip: string; s: number; state: string }[] = [];
  for (let t = 0; t < seconds; t += DT) {
    const d = c.update(DT);
    trail.push({ clip: d.b ? `${d.a.clip}>${d.b.clip}` : d.a.clip, s: d.a.s, state: c.state });
    if (done?.()) break;
  }
  return trail;
}

/** No jump cuts: within one clip the position never moves more than a frame's worth of the fastest speed. */
function expectContinuous(trail: { clip: string; s: number }[]) {
  const maxStep = 160 * DT + 1e-6; // faster than any route
  for (let i = 1; i < trail.length; i++) {
    if (trail[i].clip === trail[i - 1].clip) expect(Math.abs(trail[i].s - trail[i - 1].s)).toBeLessThanOrEqual(maxStep);
  }
}

/** Down to the axis and settled on `s`. */
function toLooking(c: MapleController, s = 190) {
  c.setGoal({ kind: "look", s });
  run(c, 10, () => c.state === "looking" && Math.abs(c.position.s - s) < 0.05);
  run(c, 0.3);
}

describe("controller: routes", () => {
  it("idle → looking: lower at 1.6×, the junction crossfade, then the spring on the axis", () => {
    const c = new MapleController(OPTS);
    expect(c.state).toBe("idle");
    c.setGoal({ kind: "look", s: 170 });
    const trail = run(c, 6, () => c.state === "looking" && Math.abs(c.position.s - 170) < 0.4);
    const clips = [...new Set(trail.map((p) => p.clip))];
    expect(clips).toEqual(["lower", "lower>axis", "axis"]);
    // lower: 60 source frames at 1.6 × 24 fps ≈ 1.56 s
    const lowerFrames = trail.filter((p) => p.clip === "lower").length;
    expect(lowerFrames * DT).toBeGreaterThan(1.45);
    expect(lowerFrames * DT).toBeLessThan(1.7);
    // The axis starts at the junction frame.
    const firstAxis = trail.find((p) => p.clip === "axis")!;
    expect(Math.abs(firstAxis.s - 200)).toBeLessThan(2);
    expectContinuous(trail);
  });

  it("looking → smiling: one track through frame 229, eased at both ends and never stopping between", () => {
    const c = new MapleController(OPTS);
    toLooking(c, 160);
    c.setGoal({ kind: "smile" });
    const events: string[] = [];
    c.onEvent((e) => events.push(e));
    const trail = run(c, 6, () => c.state === "smiling");
    expect(c.state).toBe("smiling");
    expect(events).toEqual(["smiled"]);
    expect(trail[trail.length - 1]).toMatchObject({ clip: "rise" });
    // An eased start: the first step is a fraction of a frame.
    expect(trail[1].s - 160).toBeLessThan(0.5);
    // Across the junction (axis 229 = rise 229) she keeps moving.
    const j = trail.findIndex((p) => p.clip === "rise");
    expect(trail[j].s - trail[j - 1].s).toBeGreaterThan(0.3);
    // Up the lift no faster than 1.5 × 24 fps.
    for (let i = j + 1; i < trail.length; i++) expect(trail[i].s - trail[i - 1].s).toBeLessThanOrEqual(1.5 * 24 * DT + 0.05);
    expectContinuous(trail);
  });

  it("smiling → looking: down the lift and along the axis in one move, landing on the plate", () => {
    const c = new MapleController(OPTS);
    c.snapToSmile();
    c.setGoal({ kind: "look", s: 180 });
    const events: string[] = [];
    c.onEvent((e) => events.push(e));
    const trail = run(c, 6, () => c.state === "looking" && Math.abs(c.position.s - 180) < 0.2);
    const rise = trail.filter((p) => p.clip === "rise");
    // 72 frames, at most 2.2 × 24 fps, with the start eased: between 1.36 and 2.2 s.
    expect(rise.length * DT).toBeGreaterThan(1.3);
    expect(rise.length * DT).toBeLessThan(2.2);
    expect(rise[1].s).toBeLessThan(rise[0].s);
    expect(events).toEqual(["looking"]);
    expect(c.position.clip).toBe("axis");
    expect(c.position.s).toBeCloseTo(180, 0);
    expectContinuous(trail);
  });

  it("idle → smiling goes the whole way: lower, junction, along the axis, rise", () => {
    const c = new MapleController(OPTS);
    c.setGoal({ kind: "smile" });
    const trail = run(c, 10, () => c.state === "smiling");
    expect([...new Set(trail.map((p) => p.clip))]).toEqual(["lower", "lower>axis", "axis", "rise"]);
    expect(c.state).toBe("smiling");
  });

  it("reverses mid-rise when the guest looks back down, and again when they look up", () => {
    const c = new MapleController(OPTS);
    toLooking(c, 229);
    c.setGoal({ kind: "smile" });
    run(c, 3, () => c.position.clip === "rise" && c.position.s > 260);
    const turnAt = c.position.s;
    // She slows, turns and heads back down within a fraction of a second, without a jump.
    c.setGoal({ kind: "look", s: 200 });
    const down = run(c, 0.4);
    expect(c.position.s).toBeLessThan(turnAt);
    expect(Math.max(...down.map((p) => p.s)) - turnAt).toBeLessThan(6);
    c.setGoal({ kind: "smile" });
    const up = run(c, 4, () => c.state === "smiling");
    expect(c.state).toBe("smiling");
    expectContinuous([...down, ...up]);
  });

  it("lets the lowering play through when the goal changes mid-way (it is the only way down)", () => {
    const c = new MapleController(OPTS);
    c.setGoal({ kind: "look", s: 160 });
    run(c, 0.5);
    expect(c.position.clip).toBe("lower");
    c.setGoal({ kind: "smile" });
    const trail = run(c, 10, () => c.state === "smiling");
    expect(trail[0].clip).toBe("lower");
    expect(c.state).toBe("smiling");
  });

  it("nods while smiling: rise back ten frames and forward again in 500 ms", () => {
    const c = new MapleController(OPTS);
    c.snapToSmile();
    c.nod();
    const trail = run(c, 1);
    const min = Math.min(...trail.map((p) => p.s));
    expect(min).toBeGreaterThan(290.5);
    expect(min).toBeLessThan(291.5);
    const back = trail.findIndex((p, i) => i > 3 && p.s >= 300.99);
    expect(back * DT).toBeGreaterThan(0.45);
    expect(back * DT).toBeLessThan(0.56);
    expect(c.state).toBe("smiling");
  });

  it("leaves a nod mid-way by carrying on down, without a jump", () => {
    const c = new MapleController(OPTS);
    c.snapToSmile();
    c.nod();
    run(c, 0.2);
    const s = c.position.s;
    c.setGoal({ kind: "look", s: 180 });
    c.update(DT);
    expect(c.position.clip).toBe("rise");
    expect(Math.abs(c.position.s - s)).toBeLessThan(1.5);
  });

  it("tweens on the axis with an eased timing and reports when it lands", () => {
    const c = new MapleController(OPTS);
    toLooking(c, 200);
    c.setGoal({ kind: "tween", s: 150, duration: 1.1, id: 7 });
    const trail = run(c, 2, () => c.finishedTween === 7);
    expect(trail.length * DT).toBeGreaterThan(1.05);
    expect(trail.length * DT).toBeLessThan(1.2);
    expect(c.position.s).toBeCloseTo(150, 1);
    // Eased: the first step is much smaller than a middle one.
    const first = Math.abs(trail[1].s - trail[0].s);
    const mid = Math.abs(trail[Math.floor(trail.length / 2)].s - trail[Math.floor(trail.length / 2) - 1].s);
    expect(first).toBeLessThan(mid / 4);
  });
});

describe("controller: scripts", () => {
  it("plays the intro: still, lower, far left, back to 229, the smile, then the first line", () => {
    const c = new MapleController(OPTS);
    const events: string[] = [];
    const intro = introScript({ idle: 0.4, scanLeft: 1.1, scanBack: 1.0 }, OPTS.clips.axis, (e) => events.push(e));
    let minAxis = Infinity;
    let t = 0;
    for (; t < 10; t += DT) {
      const goal = intro.update(DT, c);
      if (!goal) break;
      c.setGoal(goal);
      c.update(DT);
      if (c.position.clip === "axis") minAxis = Math.min(minAxis, c.position.s);
    }
    expect(intro.done).toBe(true);
    expect(events).toEqual(["intro"]);
    expect(minAxis).toBeLessThan(150.5);
    expect(c.state).toBe("smiling");
    // 0.4 + 1.56 + 0.17 + 1.1 + 1.0 + 2.0 ≈ 6.2 s
    expect(t).toBeGreaterThan(5.5);
    expect(t).toBeLessThan(7);
  });

  it("an approval while looking rises into the smile, speaking as her head starts to lift", () => {
    const c = new MapleController(OPTS);
    toLooking(c, 190);
    const events: string[] = [];
    const a = approvalScript(false, 0.5, (e) => events.push(e));
    let spokeWhile: string | null = null;
    for (let t = 0; t < 8; t += DT) {
      const goal = a.update(DT, c);
      if (events.length && !spokeWhile) spokeWhile = c.state;
      if (!goal) break;
      c.setGoal(goal);
      c.update(DT);
    }
    expect(events).toEqual(["approved"]);
    expect(spokeWhile).not.toBe("smiling");
    expect(c.state).toBe("smiling");
    expect(a.done).toBe(true);
  });

  it("an approval while already smiling nods and speaks at once", () => {
    const c = new MapleController(OPTS);
    c.snapToSmile();
    const events: string[] = [];
    const a = approvalScript(true, 0.6, (e) => events.push(e));
    const goal = a.update(DT, c)!;
    c.setGoal(goal);
    c.update(DT);
    expect(events).toEqual(["approved"]);
    expect(c.segment).toBe("nod");
  });
});

describe("input priority", () => {
  const toAxis = (p: { x: number; y: number }) => 150 + (p.x / 1000) * 79;
  const O = { dwellMs: 450, touchIdleMs: 2500, toAxis };
  const base: InputSnapshot = {
    now: 10_000,
    script: null,
    gazeTarget: null,
    pointer: null,
    zoneSince: 0,
    touch: null,
    boardY: 800,
    introDone: true,
  };
  const prev: Goal = { kind: "look", s: 180 };

  it("a running intro wins over the pointer above the board, but yields to a plate", () => {
    const script = { goal: { kind: "tween", s: 150, duration: 1, id: 1 } as Goal, yieldsTo: "guest" as const };
    expect(resolveGoal({ ...base, script, pointer: { x: 10, y: 10, zone: "above" }, zoneSince: 0 }, prev, O)).toBe(script.goal);
    const plate = resolveGoal({ ...base, script, gazeTarget: { point: { x: 500, y: 800 }, kind: "plate" } }, prev, O);
    expect(plate).toEqual({ kind: "look", s: toAxis({ x: 500, y: 800 }) });
    const board = resolveGoal({ ...base, script, pointer: { x: 200, y: 790, zone: "board" } }, prev, O);
    expect(board.kind).toBe("look");
  });

  it("an approval holds against the board pointer but yields to a plate under the pointer", () => {
    const script = { goal: { kind: "smile" } as Goal, yieldsTo: "hover" as const };
    expect(resolveGoal({ ...base, script, pointer: { x: 200, y: 790, zone: "board" } }, prev, O)).toBe(script.goal);
    expect(resolveGoal({ ...base, script, gazeTarget: { point: { x: 100, y: 800 }, kind: "card" } }, prev, O)).toBe(script.goal);
    expect(resolveGoal({ ...base, script, gazeTarget: { point: { x: 100, y: 800 }, kind: "plate" } }, prev, O).kind).toBe("look");
  });

  it("a gaze target beats the pointer's own position on the board", () => {
    const g = resolveGoal(
      { ...base, gazeTarget: { point: { x: 900, y: 800 }, kind: "plate" }, pointer: { x: 100, y: 790, zone: "board" } },
      prev,
      O,
    );
    expect(g).toEqual({ kind: "look", s: toAxis({ x: 900, y: 0 }) });
  });

  it("follows the pointer's x along the board, at the plates' height", () => {
    const g = resolveGoal({ ...base, pointer: { x: 300, y: 700, zone: "board" } }, prev, O);
    expect(g).toEqual({ kind: "look", s: toAxis({ x: 300, y: 800 }) });
  });

  it("smiles only after the pointer has dwelt above the board for 450 ms", () => {
    const above = { ...base, pointer: { x: 10, y: 10, zone: "above" as const } };
    expect(resolveGoal({ ...above, zoneSince: base.now - 200 }, prev, O)).toBe(prev);
    expect(resolveGoal({ ...above, zoneSince: base.now - 460 }, prev, O)).toEqual({ kind: "smile" });
    expect(resolveGoal({ ...base, pointer: { x: 0, y: 0, zone: "outside" }, zoneSince: base.now - 500 }, prev, O)).toEqual({
      kind: "smile",
    });
  });

  it("on touch, looks at the snapped plate, then smiles 2.5 s after the last touch", () => {
    const touch = { target: { x: 400, y: 800 }, lastAt: base.now - 1000 };
    expect(resolveGoal({ ...base, touch }, prev, O).kind).toBe("look");
    expect(resolveGoal({ ...base, touch: { ...touch, lastAt: base.now - 2600 } }, prev, O)).toEqual({ kind: "smile" });
  });

  it("before the intro, nothing but the guest on the board wakes her", () => {
    const idle: Goal = { kind: "idle" };
    expect(resolveGoal({ ...base, introDone: false }, idle, O)).toBe(idle);
    expect(resolveGoal({ ...base, introDone: false, pointer: { x: 0, y: 0, zone: "above" }, zoneSince: 0 }, idle, O)).toBe(idle);
    expect(resolveGoal({ ...base, introDone: false, pointer: { x: 300, y: 790, zone: "board" } }, idle, O).kind).toBe("look");
  });
});
