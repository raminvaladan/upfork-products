/**
 * What jsdom lacks and the component uses: matchMedia, IntersectionObserver, ResizeObserver, requestIdleCallback,
 * and a canvas that has no WebGL (getContext → null), which is exactly the fallback path.
 */
import { vi } from "vitest";

export const media = { reduce: false, phone: false, dark: true };

export function installDom() {
  window.matchMedia = vi.fn((query: string) => ({
    matches:
      (query.includes("prefers-reduced-motion") && media.reduce) ||
      (query.includes("max-width: 639px") && media.phone) ||
      (query.includes("prefers-color-scheme: dark") && media.dark),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;

  class IO {
    cb: IntersectionObserverCallback;
    constructor(cb: IntersectionObserverCallback) {
      this.cb = cb;
    }
    observe(el: Element) {
      this.cb([{ isIntersecting: true, intersectionRatio: 1, target: el } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
    disconnect() {}
    unobserve() {}
    takeRecords() {
      return [];
    }
  }
  class RO {
    observe() {}
    disconnect() {}
    unobserve() {}
  }
  Object.assign(window, { IntersectionObserver: IO, ResizeObserver: RO });
  Object.assign(globalThis, { IntersectionObserver: IO, ResizeObserver: RO });
  window.requestIdleCallback = ((fn: IdleRequestCallback) => window.setTimeout(() => fn({ didTimeout: false, timeRemaining: () => 10 }), 1)) as typeof window.requestIdleCallback;
  window.cancelIdleCallback = ((id: number) => clearTimeout(id)) as typeof window.cancelIdleCallback;
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  window.scrollTo = () => {};
}
