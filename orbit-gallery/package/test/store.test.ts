import { describe, expect, it, vi } from "vitest";
import { createOrbitStore, PHYSICS, visibleItems, type OrbitStoreConfig, type TransitionFactory } from "../src/hooks/store";
import type { OrbitItem } from "../src/types";

const ITEMS: OrbitItem[] = Array.from({ length: 12 }, (_, i) => ({
  id: `p${i}`,
  title: `Project ${i}`,
  image: `/p${i}.jpg`,
  featured: i % 3 === 0,
}));

const FRAME = 1 / 60;

/** A transition that runs only when the test ticks it: open goes 0 → 1 in 1.1 s, close reverses from wherever. */
function manualTransition() {
  let tick: (dt: number) => void = () => {};
  const factory: TransitionFactory = (motion, events) => {
    let direction = 0;
    tick = (dt) => {
      if (direction === 0) return;
      motion.open = Math.min(1, Math.max(0, motion.open + (direction * dt) / 1.1));
      if (direction > 0 && motion.open === 1) {
        direction = 0;
        events.onOpened();
      } else if (direction < 0 && motion.open === 0) {
        direction = 0;
        events.onClosed();
      }
    };
    return {
      open: () => (direction = 1),
      close: () => (direction = -1),
      kill: () => (direction = 0),
    };
  };
  return { factory, tick: (dt: number) => tick(dt) };
}

function makeStore(over: Partial<OrbitStoreConfig> = {}) {
  let clock = 0;
  const transition = manualTransition();
  const store = createOrbitStore({ items: ITEMS, transition: transition.factory, now: () => clock, ...over });
  return {
    store,
    /** Advance the store (and the fake clock) by `seconds`, frame by frame. */
    run(seconds: number, each?: () => void) {
      const frames = Math.round(seconds / FRAME);
      for (let i = 0; i < frames; i++) {
        clock += FRAME;
        store.step(FRAME);
        transition.tick(FRAME);
        each?.();
      }
    },
    advanceClock(seconds: number) {
      clock += seconds;
    },
  };
}

describe("navigation and snapping", () => {
  it("starts on the initial item", () => {
    const { store } = makeStore({ initialIndex: 4 });
    expect(store.getState().index).toBe(4);
    expect(store.motion.position).toBe(4);
  });

  it("springs to the next card, settles exactly on it in about 0.6 s and never overshoots", () => {
    const { store, run } = makeStore();
    store.next();
    const path: number[] = [];
    run(1, () => path.push(store.motion.position));
    expect(store.motion.position).toBe(1);
    expect(store.motion.phase).toBe("idle");
    for (let i = 1; i < path.length; i++) expect(path[i]!).toBeGreaterThanOrEqual(path[i - 1]! - 1e-12);
    expect(Math.max(...path)).toBeLessThanOrEqual(1);
    // within 1% of the card at 0.6 s, most of the way there at 0.3 s
    expect(path[Math.round(0.6 / FRAME) - 1]!).toBeGreaterThan(0.99);
    expect(path[Math.round(0.3 / FRAME) - 1]!).toBeGreaterThan(0.8);
  });

  it("queues repeated key presses: three presses move three cards", () => {
    const { store, run } = makeStore();
    store.key("ArrowRight");
    run(0.05);
    store.key("ArrowRight");
    store.key("ArrowRight");
    run(1);
    expect(store.motion.position).toBe(3);
    expect(store.getState().index).toBe(3);
  });

  it("wraps an endless arc from the last card to the first", () => {
    const onChange = vi.fn();
    const { store, run } = makeStore({ initialIndex: 11, onChange });
    store.next();
    run(1);
    expect(store.getState().index).toBe(0);
    expect(store.motion.position).toBe(12); // unwrapped: the arc kept turning the same way
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  it("goes the short way round to a far item", () => {
    const { store, run } = makeStore({ initialIndex: 1 });
    store.goTo(10);
    run(1);
    expect(store.getState().index).toBe(10);
    expect(store.motion.position).toBe(-2);
  });

  it("stops at the ends of a finite list", () => {
    const { store, run } = makeStore({ infinite: false, initialIndex: 11 });
    store.next();
    run(1);
    expect(store.getState().index).toBe(11);
    expect(store.motion.position).toBe(11);
    store.key("Home");
    run(1);
    expect(store.getState().index).toBe(0);
  });

  it("lands every fling exactly on a card, without overshooting it or jittering", () => {
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let trial = 0; trial < 300; trial++) {
      const { store, run } = makeStore();
      const start = random() * 6 - 3;
      const velocity = (random() * 2 - 1) * PHYSICS.MAX_VELOCITY;
      store.motion.position = start;
      store.motion.velocity = velocity;
      store.motion.phase = "free";
      const path = [start];
      run(4, () => path.push(store.motion.position));
      expect(store.motion.phase).toBe("idle");
      const target = store.motion.position;
      expect(Number.isInteger(target)).toBe(true);
      // At most one turn (a slow release that settles back onto the card it came from)…
      let turns = 0;
      let lastStep = 0;
      for (let i = 1; i < path.length; i++) {
        const stepped = path[i]! - path[i - 1]!;
        if (Math.abs(stepped) < 1e-9) continue;
        if (lastStep !== 0 && Math.sign(stepped) !== Math.sign(lastStep)) turns++;
        lastStep = stepped;
      }
      expect(turns).toBeLessThanOrEqual(1);
      // …and once the carousel is heading for its card it never passes it.
      const approach = Math.sign(target - path[path.length - 2]!) || 1;
      let from = path.length - 1;
      while (from > 0 && (path[from]! - path[from - 1]!) * approach >= 0) from--;
      for (let i = from; i < path.length; i++) expect((target - path[i]!) * approach).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it("travels about velocity / λ after a fling, like the free decay would", () => {
    const { store, run } = makeStore();
    store.motion.velocity = 8;
    store.motion.phase = "free";
    run(3);
    expect(store.motion.position).toBe(2); // 8 / 4 = 2 cards
  });

  it("moves one card per wheel notch", () => {
    const { store, run } = makeStore();
    expect(store.wheel(0, 100)).toBe(true);
    run(2.5);
    expect(store.motion.position).toBe(1);
    store.wheel(0, -100);
    run(2.5);
    expect(store.motion.position).toBe(0);
  });

  it("leaves vertical wheel scrolling to the page in horizontal mode", () => {
    const { store } = makeStore();
    expect(store.wheel(0, 120, "horizontal")).toBe(false);
    expect(store.wheel(120, 10, "horizontal")).toBe(true);
    expect(store.wheel(0, 120, "off")).toBe(false);
  });
});

describe("pointer", () => {
  it("needs 4 px before a press becomes a drag, so clicks still register", () => {
    const { store } = makeStore();
    store.pointerDown(100, 100);
    store.pointerMove(103, 100);
    expect(store.getState().dragging).toBe(false);
    store.pointerMove(110, 100);
    expect(store.getState().dragging).toBe(true);
  });

  it("drags 1:1 and flings on release", () => {
    const { store, run, advanceClock } = makeStore();
    store.setPixelsPerCard(400);
    store.pointerDown(800, 300);
    store.pointerMove(795, 300); // past the threshold: the drag starts here
    for (let i = 1; i <= 10; i++) {
      advanceClock(FRAME);
      store.pointerMove(795 - i * 40, 300); // 40 px per frame to the left = forward
    }
    expect(store.motion.position).toBeCloseTo(1, 5); // 400 px = one card
    store.pointerUp(395, 300);
    expect(store.getState().dragging).toBe(false);
    run(3);
    expect(store.motion.position).toBeGreaterThan(1);
    expect(Number.isInteger(store.motion.position)).toBe(true);
  });

  it("turns a tap into a select: another card comes to the front, the active one opens", () => {
    const { store, run } = makeStore();
    let under = 2;
    store.setPicker(() => ({ item: under }));
    store.pointerDown(10, 10);
    expect(store.pointerUp(10, 10)).toBe(true);
    run(1);
    expect(store.getState().index).toBe(2);
    expect(store.getState().mode).toBe("browse");
    under = 2;
    store.pointerDown(10, 10);
    store.pointerUp(10, 10);
    expect(store.getState().mode).toBe("opening");
    expect(store.getState().selected).toBe(2);
  });

  it("catches a moving carousel without clicking", () => {
    const { store, run } = makeStore();
    const picker = vi.fn(() => ({ item: 5 }));
    store.setPicker(picker);
    store.nudge(10);
    run(0.1);
    store.pointerDown(10, 10);
    store.pointerUp(10, 10);
    expect(picker).not.toHaveBeenCalled();
    run(1.5);
    expect(Number.isInteger(store.motion.position)).toBe(true);
  });

  it("rubber-bands past the ends of a finite list and springs back", () => {
    const { store, run } = makeStore({ infinite: false });
    store.setPixelsPerCard(400);
    store.pointerDown(100, 0);
    store.pointerMove(105, 0);
    store.pointerMove(505, 0); // a full card backwards from the first one
    expect(store.motion.position).toBeCloseTo(-0.35, 5);
    store.pointerUp(505, 0);
    run(1);
    expect(store.motion.position).toBe(0);
  });
});

describe("open and close", () => {
  it("opens the active card with Enter and closes with Escape", () => {
    const onSelect = vi.fn();
    const { store, run } = makeStore({ onSelect });
    store.key("Enter");
    expect(store.getState().mode).toBe("opening");
    expect(onSelect).toHaveBeenCalledWith(ITEMS[0], 0);
    run(1.2);
    expect(store.getState().mode).toBe("open");
    expect(store.motion.open).toBe(1);
    store.key("Escape");
    expect(store.getState().mode).toBe("closing");
    run(1.2);
    expect(store.getState().mode).toBe("browse");
    expect(store.getState().selected).toBe(-1);
    expect(store.motion.open).toBe(0);
  });

  it("reverses mid-flight and survives spam clicks", () => {
    const { store, run } = makeStore();
    store.setPicker(() => ({ item: 0 }));
    store.open(0);
    run(0.5);
    const halfway = store.motion.open;
    expect(halfway).toBeGreaterThan(0.3);
    store.close();
    run(0.1);
    expect(store.motion.open).toBeLessThan(halfway); // going back from where it was
    // Click the card again while it is closing: it opens again, from where it is.
    store.pointerDown(0, 0);
    store.pointerUp(0, 0);
    expect(store.getState().mode).toBe("opening");
    for (let i = 0; i < 20; i++) {
      store.pointerDown(0, 0);
      store.pointerUp(0, 0);
      store.key("Enter");
      run(0.02);
    }
    run(1.5);
    expect(store.getState().mode).toBe("open");
    store.close();
    store.close();
    run(1.5);
    expect(store.getState().mode).toBe("browse");
    expect(store.motion.open).toBe(0);
  });

  it("ignores navigation while a card is open", () => {
    const { store, run } = makeStore();
    store.open(0);
    run(1.2);
    store.next();
    expect(store.wheel(0, 100)).toBe(false);
    store.pointerDown(0, 0);
    store.pointerMove(200, 0);
    run(1);
    expect(store.motion.position).toBe(0);
  });
});

describe("filter", () => {
  const featured = (item: OrbitItem) => Boolean(item.featured);

  it("starts on the featured set and toggles to the full one", () => {
    const { store } = makeStore({ filter: featured });
    expect(store.getState().filtered).toBe(true);
    expect(store.getState().visible).toEqual([0, 3, 6, 9]);
    store.toggleFilter();
    expect(store.getState().filtered).toBe(false);
    expect(store.getState().visible).toHaveLength(12);
  });

  it("keeps the active item in place and records the shift for the cards", () => {
    const { store, run } = makeStore({ filter: featured, initialFiltered: false, initialIndex: 6 });
    expect(store.motion.position).toBe(6);
    store.setFiltered(true);
    expect(store.getState().index).toBe(6);
    expect(store.motion.position).toBe(2); // item 6 is the third featured item
    expect(store.motion.slotShift).toBe(-4);
    run(1);
    expect(store.getState().index).toBe(6);
  });

  it("moves to the next featured item when the active one is filtered out", () => {
    const { store } = makeStore({ filter: featured, initialFiltered: false, initialIndex: 4 });
    store.setFiltered(true);
    expect(store.getState().index).toBe(6);
  });

  it("falls back to every item when the filter would leave none", () => {
    expect(visibleItems(ITEMS, () => false, true)).toHaveLength(12);
  });
});

describe("layouts and options", () => {
  it("brings an unwrapped position back in range when leaving the endless arc", () => {
    const { store, run } = makeStore({ initialIndex: 11 });
    store.next();
    store.next();
    run(1);
    expect(store.motion.position).toBe(13);
    store.setLayout("grid");
    expect(store.isEndless()).toBe(false);
    expect(store.motion.position).toBe(1);
    expect(store.getState().index).toBe(1);
  });

  it("does nothing when configured with equal items again", () => {
    const listener = vi.fn();
    const { store } = makeStore();
    store.subscribe(listener);
    store.configure({ items: ITEMS.map((item) => ({ ...item })) });
    store.configure({ filter: undefined });
    expect(listener).not.toHaveBeenCalled();
  });

  it("advances on autoplay once ready, and waits while paused", () => {
    const { store, run } = makeStore({ autoplay: 2 });
    run(3);
    expect(store.getState().index).toBe(0); // not before the intro has finished
    store.setReady();
    run(2.8);
    expect(store.getState().index).toBe(1);
    store.setPaused("hover", true);
    run(5);
    expect(store.getState().index).toBe(1);
    store.setPaused("hover", false);
    run(2.8);
    expect(store.getState().index).toBe(2);
  });

  it("moves instantly under reduced motion", () => {
    const { store } = makeStore({ reducedMotion: true });
    store.next();
    expect(store.motion.position).toBe(1);
    store.open(1);
    expect(store.getState().mode).toBe("opening");
  });
});
