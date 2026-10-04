"use client";

import { lazy, Suspense, useEffect, useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { arcRingSlots } from "./layouts";
import { useInertialDrag } from "./hooks/useInertialDrag";
import { useOrbitGallery } from "./hooks/useOrbitGallery";
import { ORBIT_GALLERY_CSS } from "./styles";
import { fixedMode, themeTokens, themeVars, type ThemeMode } from "./theme";
import type { OrbitGalleryProps, OrbitItem } from "./types";

const Scene = lazy(() => import("./Scene"));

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
    wheel = "all",
    scrollSource,
    className,
    style,
    ref,
  } = props;
  const labels = { ...DEFAULT_LABELS, ...labelProps };
  const reducedMotion = usePrefersReducedMotion();
  const gallery = useOrbitGallery({
    items,
    filter,
    infinite: infinite ?? layout === "arc",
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
  useInertialDrag(rootRef, gallery, { wheel, scrollSource });
  const focusVisible = useRef(false);

  const mode = useThemeMode(theme);
  const tokens = themeTokens(theme, mode);
  const fixed = fixedMode(theme);
  const webgl = useWebGL();

  const cardWidth = cardAspect;
  const ringMin = arcRingSlots(radius, cardWidth, gap);
  const maxCopies = useMemo(() => copiesNeeded(items, filter, ringMin), [items, filter, ringMin]);

  return (
    <div
      ref={rootRef}
      className={`og-root${className ? ` ${className}` : ""}`}
      data-og-theme={fixed ? fixed : "auto"}
      data-og-dragging={state.dragging ? "" : undefined}
      style={{ ...(theme === "auto" ? null : themeVars(tokens)), ...style }}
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
      {webgl === true && (
        <Suspense fallback={null}>
          <Scene
            store={gallery}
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
          />
        </Suspense>
      )}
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

/** Whether WebGL 2 is available: null until mounted (the server and the first render draw no canvas). */
function useWebGL() {
  const [supported, setSupported] = useState<boolean | null>(null);
  useEffect(() => {
    let ok = false;
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2");
      ok = Boolean(gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      ok = false;
    }
    setSupported(ok);
  }, []);
  return supported;
}
