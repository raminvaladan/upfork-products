/**
 * A plucked-string note, synthesized with Karplus–Strong and a small generated reverb.
 * The AudioContext is created on first use and resumed if the browser suspended it, so it only
 * makes a sound after the visitor has interacted with the page.
 */

let ac: AudioContext | null = null;
let master: GainNode | null = null;
let reverbSend: GainNode | null = null;
let noteIndex = 0;

// D pentatonic: D3 E3 G3 A3 C4 D4 E4 G4
const NOTES = [146.83, 164.81, 196, 220, 261.63, 293.66, 329.63, 392];
const BODY = [
  { frequency: 100, q: 1.2, gain: 0.5 },
  { frequency: 220, q: 2, gain: 0.3 },
];

function getAudio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ac) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.9;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.006;
    comp.release.value = 0.22;
    master.connect(comp);
    comp.connect(ac.destination);

    const len = Math.floor(2.2 * ac.sampleRate);
    const ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    }
    const conv = ac.createConvolver();
    conv.buffer = ir;
    reverbSend = ac.createGain();
    reverbSend.gain.value = 0.42;
    reverbSend.connect(conv);
    conv.connect(master);
  }
  if (ac.state === "suspended") ac.resume().catch(() => {});
  return ac;
}

/** Plays one note; louder and brighter the further the string was pulled (in px). */
export function pluck(displacement: number) {
  const ctx = getAudio();
  if (!ctx || !master || !reverbSend || ctx.state !== "running") return;
  const s = Math.min(Math.abs(displacement) / 60, 1);
  if (s < 0.05) return;

  noteIndex = (noteIndex + 1 + Math.floor(Math.random() * 2)) % NOTES.length;
  const freq = NOTES[noteIndex] * (1 + (Math.random() * 2 - 1) * 0.004);
  const sr = ctx.sampleRate;
  const period = Math.max(2, Math.floor(sr / freq));
  const total = Math.floor(3.2 * sr);
  const buf = ctx.createBuffer(1, total, sr);
  const out = buf.getChannelData(0);
  const line = new Float32Array(period);

  let lp = 0;
  const bright = 0.1 + 0.12 * s;
  for (let i = 0; i < period; i++) {
    lp += (Math.random() * 2 - 1 - lp) * bright;
    line[i] = lp * Math.min(1, i / (0.4 * period));
  }
  const decay = 0.996 - (1 - s) * 0.003;
  let idx = 0;
  let prev = 0;
  for (let i = 0; i < total; i++) {
    const cur = line[idx];
    const v = 0.75 * ((cur + line[(idx + 1) % period]) * 0.5) + 0.25 * prev;
    prev = v;
    line[idx] = v * decay;
    out[i] = cur;
    idx = (idx + 1) % period;
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 750 + 700 * s;
  low.Q.value = 0.5;
  const high = ctx.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = 70;
  src.connect(low);
  low.connect(high);

  const body = ctx.createGain();
  body.gain.value = 1;
  high.connect(body);
  BODY.forEach(({ frequency, q, gain }) => {
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = frequency;
    bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = gain;
    high.connect(bp);
    bp.connect(g);
    g.connect(body);
  });

  const env = ctx.createGain();
  const peak = 0.16 + 0.34 * s;
  const t = ctx.currentTime;
  env.gain.setValueAtTime(1e-4, t);
  env.gain.exponentialRampToValueAtTime(peak, t + 0.025);
  env.gain.exponentialRampToValueAtTime(0.45 * peak, t + 0.6);
  env.gain.exponentialRampToValueAtTime(1e-4, t + 3.2);
  body.connect(env);

  const pan = ctx.createStereoPanner?.();
  if (pan) {
    pan.pan.value = (Math.random() * 2 - 1) * 0.35;
    env.connect(pan);
    pan.connect(master);
    pan.connect(reverbSend);
  } else {
    env.connect(master);
    env.connect(reverbSend);
  }
  src.start(t);
  src.stop(t + 3.2);
  src.onended = () => {
    src.disconnect();
    low.disconnect();
    high.disconnect();
    body.disconnect();
    env.disconnect();
    pan?.disconnect();
  };
}

/** Wake the audio context on the first real gesture, so later hover plucks can sound. */
export function primeAudioOnGesture() {
  if (typeof window === "undefined") return () => {};
  const wake = () => {
    getAudio();
    remove();
  };
  const remove = () => {
    window.removeEventListener("pointerdown", wake);
    window.removeEventListener("keydown", wake);
  };
  window.addEventListener("pointerdown", wake, { once: true });
  window.addEventListener("keydown", wake, { once: true });
  return remove;
}
