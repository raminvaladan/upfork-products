/**
 * One sound at a time across a desktop. Each audio window gets its own element from here (so the window and its
 * expanded view share one playhead); starting one pauses whichever was playing, whoever started it.
 */
export type AudioLike = {
  src: string;
  paused: boolean;
  currentTime: number;
  duration: number;
  play(): Promise<void> | void;
  pause(): void;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
};

export type AudioController = ReturnType<typeof createAudioController>;

const makeAudio = (src: string): AudioLike => {
  const el = new Audio();
  el.preload = "metadata";
  el.src = src;
  return el;
};

export function createAudioController(create: (src: string) => AudioLike = makeAudio) {
  const els = new Map<string, { el: AudioLike; off: () => void }>();
  const listeners = new Set<() => void>();
  let playing: string | null = null;
  const set = (key: string | null) => {
    if (playing === key) return;
    playing = key;
    for (const l of listeners) l();
  };

  const api = {
    /** The element for a key, made on first use. */
    get(key: string, src: string): AudioLike {
      const known = els.get(key);
      if (known) return known.el;
      const el = create(src);
      const onPlay = () => {
        if (playing && playing !== key) els.get(playing)?.el.pause();
        set(key);
      };
      const onStop = () => {
        if (playing === key) set(null);
      };
      el.addEventListener("play", onPlay);
      el.addEventListener("pause", onStop);
      el.addEventListener("ended", onStop);
      els.set(key, {
        el,
        off: () => {
          el.removeEventListener("play", onPlay);
          el.removeEventListener("pause", onStop);
          el.removeEventListener("ended", onStop);
        },
      });
      return el;
    },
    play(key: string) {
      const entry = els.get(key);
      if (!entry) return;
      if (playing && playing !== key) els.get(playing)?.el.pause();
      set(key);
      const p = entry.el.play();
      if (p && typeof p.catch === "function") p.catch(() => playing === key && set(null));
    },
    pause(key: string) {
      els.get(key)?.el.pause();
      if (playing === key) set(null);
    },
    toggle(key: string) {
      if (playing === key) api.pause(key);
      else api.play(key);
    },
    pauseAll() {
      for (const { el } of els.values()) el.pause();
      set(null);
    },
    playing: () => playing,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Pauses and forgets an element (its window unmounted). */
    release(key: string) {
      const entry = els.get(key);
      if (!entry) return;
      entry.el.pause();
      entry.off();
      els.delete(key);
      if (playing === key) set(null);
    },
    dispose() {
      for (const key of [...els.keys()]) api.release(key);
      listeners.clear();
    },
  };
  return api;
}
