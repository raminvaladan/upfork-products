import { describe, expect, it, vi } from "vitest";
import { createAudioController, type AudioLike } from "../engine/audioController";

class FakeAudio implements AudioLike {
  paused = true;
  currentTime = 0;
  duration = 184;
  private l = new Map<string, Set<() => void>>();
  constructor(public src: string) {}
  play() {
    this.paused = false;
    this.emit("play");
    return Promise.resolve();
  }
  pause() {
    if (this.paused) return;
    this.paused = true;
    this.emit("pause");
  }
  end() {
    this.paused = true;
    this.emit("ended");
  }
  emit(type: string) {
    for (const f of this.l.get(type) ?? []) f();
  }
  addEventListener(type: string, f: () => void) {
    if (!this.l.has(type)) this.l.set(type, new Set());
    this.l.get(type)!.add(f);
  }
  removeEventListener(type: string, f: () => void) {
    this.l.get(type)?.delete(f);
  }
  listeners() {
    return [...this.l.values()].reduce((n, s) => n + s.size, 0);
  }
}

const setup = () => {
  const made: FakeAudio[] = [];
  const ac = createAudioController((src) => {
    const a = new FakeAudio(src);
    made.push(a);
    return a;
  });
  return { ac, made };
};

describe("audioController", () => {
  it("makes one element per key, lazily", () => {
    const { ac, made } = setup();
    expect(made).toHaveLength(0);
    const a = ac.get("one", "/a.mp3");
    expect(ac.get("one", "/a.mp3")).toBe(a);
    expect(made).toHaveLength(1);
  });

  it("plays one at a time", () => {
    const { ac, made } = setup();
    ac.get("one", "/a.mp3");
    ac.get("two", "/b.mp3");
    ac.play("one");
    expect(ac.playing()).toBe("one");
    ac.play("two");
    expect(made[0].paused).toBe(true);
    expect(made[1].paused).toBe(false);
    expect(ac.playing()).toBe("two");
  });

  it("follows the elements: a play started elsewhere pauses the other, an end clears it", () => {
    const { ac, made } = setup();
    ac.get("one", "/a.mp3");
    ac.get("two", "/b.mp3");
    ac.play("one");
    void made[1].play();
    expect(made[0].paused).toBe(true);
    expect(ac.playing()).toBe("two");
    made[1].end();
    expect(ac.playing()).toBeNull();
  });

  it("toggles, pauses all and notifies once per change", () => {
    const { ac } = setup();
    const fn = vi.fn();
    ac.subscribe(fn);
    ac.get("one", "/a.mp3");
    ac.toggle("one");
    expect(ac.playing()).toBe("one");
    ac.toggle("one");
    expect(ac.playing()).toBeNull();
    ac.play("one");
    ac.pauseAll();
    expect(ac.playing()).toBeNull();
    expect(fn).toHaveBeenCalledTimes(4);
  });

  it("clears a play that the browser refused", async () => {
    const ac = createAudioController((src) => {
      const a = new FakeAudio(src);
      a.play = () => Promise.reject(new Error("NotAllowedError"));
      return a;
    });
    ac.get("one", "/a.mp3");
    ac.play("one");
    expect(ac.playing()).toBe("one");
    await Promise.resolve();
    await Promise.resolve();
    expect(ac.playing()).toBeNull();
  });

  it("releases elements and their listeners", () => {
    const { ac, made } = setup();
    ac.get("one", "/a.mp3");
    ac.play("one");
    ac.release("one");
    expect(made[0].paused).toBe(true);
    expect(made[0].listeners()).toBe(0);
    expect(ac.playing()).toBeNull();
    ac.get("two", "/b.mp3");
    ac.dispose();
    expect(made[1].listeners()).toBe(0);
  });
});
