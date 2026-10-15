"use client";

/**
 * Sounds made with WebAudio (no audio files): a bright two-note chime for a new kitchen ticket and a
 * softer, lower one for the order board. Browsers only allow sound after the first tap or key press on
 * the page, so `unlockAudio()` is wired to the first interaction.
 */
let ctx: AudioContext | null = null;

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

export function audioReady(): boolean {
  return ctx?.state === "running";
}

export function unlockAudio(): Promise<boolean> {
  const c = context();
  if (!c) return Promise.resolve(false);
  if (c.state === "running") return Promise.resolve(true);
  return c.resume().then(
    () => c.state === "running",
    () => false,
  );
}

type Note = { f: number; at: number; dur: number; gain: number };

const voices: Record<"ticket" | "ready" | "tap", Note[]> = {
  // A5 then E6: clear over kitchen noise without being shrill.
  ticket: [
    { f: 880, at: 0, dur: 0.9, gain: 0.22 },
    { f: 1318.5, at: 0.13, dur: 1.2, gain: 0.18 },
  ],
  // E5 → B5 → E6, gentle: the guest-facing board.
  ready: [
    { f: 659.25, at: 0, dur: 1.1, gain: 0.14 },
    { f: 987.77, at: 0.16, dur: 1.2, gain: 0.12 },
    { f: 1318.5, at: 0.32, dur: 1.4, gain: 0.08 },
  ],
  tap: [{ f: 1046.5, at: 0, dur: 0.18, gain: 0.08 }],
};

export function chime(kind: keyof typeof voices = "ticket") {
  const c = context();
  if (!c || c.state !== "running") return;
  const t0 = c.currentTime + 0.01;
  const out = c.createGain();
  out.gain.value = 1;
  out.connect(c.destination);
  for (const n of voices[kind]) {
    for (const [type, mult, g] of [
      ["sine", 1, 1],
      ["triangle", 2, 0.12],
    ] as const) {
      const osc = c.createOscillator();
      const env = c.createGain();
      osc.type = type;
      osc.frequency.value = n.f * mult;
      env.gain.setValueAtTime(0.0001, t0 + n.at);
      env.gain.exponentialRampToValueAtTime(n.gain * g, t0 + n.at + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + n.at + n.dur);
      osc.connect(env).connect(out);
      osc.start(t0 + n.at);
      osc.stop(t0 + n.at + n.dur + 0.05);
    }
  }
}
