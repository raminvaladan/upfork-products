"use client";

// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { lazy, Suspense, useEffect, useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { A11yList } from "@/components/orbit-gallery-a11y-list";
import { Cursor, type CursorBridge } from "@/components/orbit-gallery-cursor";
import { CssScroller } from "@/components/orbit-gallery-css-scroller";
import { DetailView } from "@/components/orbit-gallery-detail";
import { Overlay } from "@/components/orbit-gallery-overlay";
import { arcRingSlots } from "@/components/orbit-gallery-layouts";
import { useInertialDrag } from "@/components/orbit-gallery-input";
import { useOrbitGallery } from "@/components/orbit-gallery-hook";
import { ORBIT_GALLERY_CSS, fixedMode, overrides, themeTokens, themeVars, type ThemeMode } from "@/components/orbit-gallery-theme";
import type { OrbitGalleryProps, OrbitItem } from "@/components/orbit-gallery-types";
export { useOrbitGallery, type OrbitGalleryController, type UseOrbitGalleryOptions } from "@/components/orbit-gallery-hook";
export { useInertialDrag, fromLenis, type InertialDragOptions } from "@/components/orbit-gallery-input";
export {
  createOrbitStore,
  gsapTransition,
  PHYSICS,
  TRANSITION,
  type MotionPhase,
  type OrbitMode,
  type OrbitMotion,
  type OrbitState,
  type OrbitStore,
  type OrbitStoreConfig,
  type Picker,
  type TransitionDriver,
  type TransitionFactory,
} from "@/components/orbit-gallery-store";
export {
  arcLayout,
  arcOffset,
  arcPitch,
  arcRingSlots,
  copyTransform,
  createTransform,
  gridLayout,
  gridShape,
  layouts,
  lerpTransform,
  stackLayout,
} from "@/components/orbit-gallery-layouts";
export { darkTheme, lightTheme, themeTokens, themeVars } from "@/components/orbit-gallery-theme";
export type {
  CardTransform,
  EffectsPreset,
  FloorMode,
  LayoutFn,
  LayoutName,
  LayoutParams,
  OrbitGalleryHandle,
  OrbitGalleryProps,
  OrbitItem,
  OrbitLabels,
  QualityMode,
  ScrollSource,
  ThemeName,
  ThemeOverrides,
  ThemeTokens,
  WheelMode,
} from "@/components/orbit-gallery-types";

// ── from package/src/OrbitGallery.tsx ────────────────────────────────────────────────────────────────────────────────

const Scene = lazy(() => import("@/components/orbit-gallery-scene"));

/** The first title waits for the cards' intro, rising this long after the scene has drawn its first frame… */
const TITLE_AFTER_SCENE_MS = 850;
/** …but never longer than this after mount, so a slow GPU never hides the title (it is the page's largest text). */
const TITLE_MAX_WAIT_MS = 1400;
/** Without a WebGL intro (no WebGL, reduced motion) the title rises right away. */
const TITLE_NO_INTRO_MS = 120;

const DEFAULT_LABELS = {
  drag: "Drag",
  open: "Open",
  close: "Close",
  featured: "Featured",
  full: "Full",
  visit: "Visit project",
  view: "View",
  carousel: "Projects",
};

/**
 * OrbitGallery: project cards on a curved arc over a reflective floor. Drag, scroll or use the arrow keys to turn
 * it; click the front card to open it.
 */
export function OrbitGallery(props: OrbitGalleryProps) {
  const {
    items,
    layout = "arc",
    radius = 4.2,
    curvature = 0.6,
    cardAspect = 16 / 10,
    gap = 0.08,
    infinite,
    autoplay = false,
    snap = true,
    theme = "dark",
    floor = "reflective",
    effects = "balanced",
    quality = "auto",
    filter,
    initialIndex = 0,
    onSelect,
    onChange,
    labels: labelProps,
    renderDetail,
    brand,
    nav,
    cta,
    wheel = "all",
    scrollSource,
    persistFilter = true,
    className,
    style,
    ref,
  } = props;
  const labels = { ...DEFAULT_LABELS, ...labelProps };
  const reducedMotion = usePrefersReducedMotion();
  const webgl = useWebGL();
  const gallery = useOrbitGallery({
    items,
    filter,
    // The CSS fallback is a finite strip.
    infinite: webgl === false ? false : (infinite ?? layout === "arc"),
    snap,
    autoplay,
    initialIndex,
    layout,
    reducedMotion,
    onChange,
    onSelect,
  });
  const { state } = gallery;

  useImperativeHandle(
    ref,
    () => ({
      next: gallery.next,
      prev: gallery.prev,
      goTo: gallery.goTo,
      open: (index?: number) => gallery.open(index),
      close: gallery.close,
      nudge: gallery.nudge,
    }),
    [gallery],
  );

  const rootRef = useRef<HTMLDivElement>(null);
  useInertialDrag(rootRef, gallery.store, { wheel, scrollSource, pointer: webgl !== false });
  const focusVisible = useRef(false);

  const mode = useThemeMode(theme);
  const tokens = themeTokens(theme, mode);
  const fixed = fixedMode(theme);

  const cardWidth = cardAspect;
  const ringMin = arcRingSlots(radius, cardWidth, gap);
  const maxCopies = useMemo(() => copiesNeeded(items, filter, ringMin), [items, filter, ringMin]);

  // The first title rises with the cards' intro: when the scene draws its first frame, or after a ceiling.
  const mountedAt = useRef(0);
  const [revealDelay, setRevealDelay] = useState(TITLE_MAX_WAIT_MS);
  useEffect(() => {
    mountedAt.current = performance.now();
  }, []);
  useEffect(() => {
    if (webgl === false || reducedMotion) setRevealDelay(TITLE_NO_INTRO_MS);
  }, [webgl, reducedMotion]);
  const onSceneReady = () => {
    const since = performance.now() - mountedAt.current;
    setRevealDelay((delay) => Math.min(delay, since + TITLE_AFTER_SCENE_MS));
  };

  // Featured / Full lives in the URL hash (#featured, #full): read once after mount, written on every change.
  // Guarded: a sandboxed frame may not allow history access, and nothing depends on it.
  const hasFilter = Boolean(filter);
  useEffect(() => {
    if (!hasFilter || !persistFilter) return;
    try {
      const hash = window.location.hash;
      if (hash === "#featured") gallery.store.setFiltered(true);
      else if (hash === "#full") gallery.store.setFiltered(false);
    } catch {
      // no access to location
    }
    // only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const filterWritten = useRef(false);
  useEffect(() => {
    if (!filterWritten.current) {
      filterWritten.current = true;
      return;
    }
    if (!hasFilter || !persistFilter) return;
    try {
      const url = new URL(window.location.href);
      url.hash = state.filtered ? "featured" : "full";
      window.history.replaceState(window.history.state, "", url);
    } catch {
      // no access to history
    }
  }, [state.filtered, hasFilter, persistFilter]);

  const [accent, setAccent] = useState<string | null>(null);
  const bridge = useRef<CursorBridge>({ hover: false, x: 0, y: 0, speed: 0 }).current;
  const cursor = useFinePointer() && !reducedMotion;
  const [interacted, setInteracted] = useState(false);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || interacted) return;
    const done = () => setInteracted(true);
    root.addEventListener("pointerdown", done, { once: true });
    root.addEventListener("wheel", done, { once: true, passive: true });
    root.addEventListener("keydown", done, { once: true });
    return () => {
      root.removeEventListener("pointerdown", done);
      root.removeEventListener("wheel", done);
      root.removeEventListener("keydown", done);
    };
  }, [interacted]);

  return (
    <div
      ref={rootRef}
      className={`og-root${className ? ` ${className}` : ""}`}
      data-og-theme={fixed ? fixed : "auto"}
      data-og-dragging={state.dragging ? "" : undefined}
      data-og-webgl={webgl ? "" : undefined}
      data-og-detail={state.mode !== "browse" ? "" : undefined}
      data-og-cursor={cursor && webgl ? "" : undefined}
      // Fixed themes set every token inline; "auto" leaves the colours to the stylesheet (no flash before hydration)
      // and sets only the tokens you gave.
      style={{ ...themeVars(fixed ? tokens : overrides(theme)), ...style }}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.carousel}
      onFocus={(event) => {
        focusVisible.current = event.target === rootRef.current && rootRef.current.matches(":focus-visible");
      }}
      onBlur={() => {
        focusVisible.current = false;
      }}
    >
      <style href="orbit-gallery" precedence="default">
        {ORBIT_GALLERY_CSS}
      </style>
      <A11yList
        items={items}
        state={state}
        store={gallery.store}
        label={labels.carousel}
        onFocusChange={(focused) => {
          focusVisible.current = focused;
        }}
      />
      {webgl === false && <CssScroller items={items} state={state} store={gallery.store} reducedMotion={reducedMotion} />}
      {webgl === true && (
        <Suspense fallback={null}>
          <Scene
            store={gallery.store}
            cards={{
              items,
              radius,
              curvature,
              gap,
              cardWidth,
              cardHeight: 1,
              maxCopies,
              ringMin,
              tokens,
              dark: mode === "dark",
              reducedMotion,
              glow: mode === "dark" ? 0.9 : 0.6,
            }}
            floor={floor}
            effects={reducedMotion ? "off" : effects}
            quality={quality}
            focusVisible={focusVisible}
            bridge={bridge}
            onAccent={setAccent}
            onReady={onSceneReady}
          />
        </Suspense>
      )}
      <Overlay
        items={items}
        state={state}
        accent={accent}
        revealDelay={revealDelay}
        brand={brand}
        nav={nav}
        cta={cta}
        labels={labels}
        onToggleFilter={(featured) => gallery.store.setFiltered(featured)}
        showHint={!interacted}
      />
      {state.selected >= 0 && items[state.selected] && (
        <DetailView
          item={items[state.selected]!}
          index={Math.max(0, state.visible.indexOf(state.selected))}
          total={state.visible.length}
          state={state}
          motion={gallery.store.motion}
          labels={labels}
          renderDetail={renderDetail}
          onClose={gallery.store.close}
          returnFocus={rootRef}
        />
      )}
      {cursor && webgl && <Cursor rootRef={rootRef} state={state} bridge={bridge} labels={labels} />}
    </div>
  );
}

/** Copies per item an endless ring needs in either filter state, so the wrap point always stays out of view. */
function copiesNeeded(items: OrbitItem[], filter: ((item: OrbitItem) => boolean) | undefined, ringMin: number) {
  const counts = [items.length];
  if (filter) {
    const featured = items.filter(filter).length;
    if (featured > 0) counts.push(featured);
  }
  return Math.max(1, ...counts.map((n) => (n > 1 ? Math.ceil(ringMin / n) : 1)));
}

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

/** prefers-reduced-motion, false on the server and in the first client render. */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(reducedMotionQuery);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false,
  );
}

/**
 * The theme mode for "auto": the page's `.dark` or `.light` class on <html> when it has one, else the system
 * preference. Fixed themes return their own mode. "dark" on the server.
 */
export function useThemeMode(theme: OrbitGalleryProps["theme"]): ThemeMode {
  const fixed = fixedMode(theme);
  const auto = useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-color-scheme: dark)");
      query.addEventListener("change", onChange);
      const observer = new MutationObserver(onChange);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
      return () => {
        query.removeEventListener("change", onChange);
        observer.disconnect();
      };
    },
    () => {
      const root = document.documentElement;
      if (root.classList.contains("dark")) return "dark";
      if (root.classList.contains("light")) return "light";
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    },
    () => "dark" as const,
  );
  return fixed ?? auto;
}

/** A mouse or trackpad (the custom cursor is for those only). False on the server. */
function useFinePointer() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(hover: hover) and (pointer: fine)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(hover: hover) and (pointer: fine)").matches,
    () => false,
  );
}

function probeWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

/** Whether WebGL 2 is available: null until mounted (the server and the first render draw no canvas). */
function useWebGL() {
  const [supported, setSupported] = useState<boolean | null>(null);
  useEffect(() => {
    setSupported(probeWebGL());
  }, []);
  return supported;
}

// ── from package/src/index.ts ────────────────────────────────────────────────────────────────────────────────────────
