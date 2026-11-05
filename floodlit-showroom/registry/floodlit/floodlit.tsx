"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AddToBagPill, type PillState } from "./add-to-bag-pill";
import { BagDrawer } from "./bag-drawer";
import { focalLength, restPose, type Pose } from "./camera";
import { createEngine, type Engine, type RoomShoe } from "./engine";
import { layoutWall, SHOE_Z, type WallLayout } from "./layout";
import { contrastInk } from "./lighting";
import { createRoom, type Room } from "./room";
import { sizeLabel, SizeTiles, type SizeUnit } from "./size-tiles";
import type { BagLine, FloodlitLabels, FloodlitProps, Shoe, ShoeSize } from "./types";
import "./floodlit.css";

const WARM = "#FFB27A";

const DEFAULT_LABELS: FloodlitLabels = {
  backToWall: "Back to the wall",
  hint: "Point at a shelf to light it. Click to walk up.",
  hintTouch: "Tap a pair to walk up.",
  chooseSize: "Choose your size",
  addToBag: "Add to bag",
  adding: "Adding",
  inBag: "In your bag",
  addAnother: "Add another",
  couldNotAdd: "Couldn't add. Try again",
  viewBag: "View bag",
  size: "Size",
  soldOut: "sold out",
  onlyLeft: (n) => `Only ${n} left`,
  yourSize: "Your size",
  chooseSizeFirst: "Choose a size first.",
  materialsAndFit: "Materials and fit",
  previous: "Previous pair",
  next: "Next pair",
  nowViewing: (name) => `Now viewing ${name}`,
  addedLive: (name) => `${name} is in your bag`,
  zoomIn: "Look closer",
  zoomOut: "Step back from the shoe",
  yourBag: "Your bag",
  bagEmpty: "Your bag is empty.",
  backToRoom: "Back to the room",
  subtotal: "Subtotal",
  checkout: "Checkout",
  remove: "Remove",
  closeBag: "Close the bag",
  increase: "One more",
  decrease: "One less",
  demoLine: null,
};

const defaultFormat = (() => {
  const cache = new Map<string, Intl.NumberFormat>();
  return (amount: number, currency: string) => {
    let f = cache.get(currency);
    if (!f) {
      f = new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: amount % 1 ? 2 : 0 });
      cache.set(currency, f);
    }
    return f.format(amount);
  };
})();

function screenAt(pose: Pose, W: number, H: number, x: number, y: number, z: number): [number, number] {
  const k = focalLength(W) / (pose.z - z);
  return [W / 2 + (x - pose.x) * k + (pose.shiftX * W) / 2, H / 2 + (y - pose.y) * k - (pose.shiftY * H) / 2];
}

export function Floodlit(props: FloodlitProps) {
  const { shoes, wall, theme = "dark", ledMode = "shoe", ledColor, syncUrl, heading, eyebrow, detailTop = 0, onOpenChange, onAddToBag, onCheckout, dir = "ltr", className } = props;
  const labels = useMemo(() => ({ ...DEFAULT_LABELS, ...props.labels }), [props.labels]);
  const formatPrice = props.formatPrice ?? defaultFormat;
  const urlParam = typeof syncUrl === "object" ? syncUrl.param : "shoe";

  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roomRef = useRef<Room | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const layoutRef = useRef<WallLayout | null>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const tilesRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  const panelFirstRef = useRef<HTMLButtonElement>(null);
  const loadedLarge = useRef(new Set<number>());
  const addToken = useRef(0);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addingNow = useRef(false);
  const returnFocusTo = useRef(-1);

  const [size, setSize] = useState({ w: 0, h: 0 });
  const [glReady, setGlReady] = useState(false);
  const [glFailed, setGlFailed] = useState(false);
  const [focusIndex, setFocusIndex] = useState(-1);
  const [panelShown, setPanelShown] = useState(false);
  const [travel, setTravel] = useState(1);
  const [along, setAlong] = useState(false);
  const [unit, setUnit] = useState<SizeUnit>("eu");
  const [remembered, setRemembered] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [pill, setPill] = useState<PillState>("needs-size");
  const [reserved, setReserved] = useState<{ kind: "none" | "hint" | "added" | "error" | "stock"; text?: string }>({ kind: "none" });
  const [tilePulse, setTilePulse] = useState(0);
  const [live, setLive] = useState("");
  const [zoomed, setZoomed] = useState(false);
  const [view, setView] = useState(0);
  const [bagInternal, setBagInternal] = useState<BagLine[]>([]);
  const [bagOpenInternal, setBagOpenInternal] = useState(false);
  const [titleSize, setTitleSize] = useState(56);
  const [boxInfo, setBoxInfo] = useState<{ x0: number; y0: number; x1: number; y1: number; panelLeft: number } | null>(null);
  const [isDark, setIsDark] = useState(theme !== "light");

  const bag = props.bag ?? bagInternal;
  const bagOpen = props.bagOpen ?? bagOpenInternal;
  const setBag = useCallback(
    (lines: BagLine[]) => {
      setBagInternal(lines);
      props.onBagChange?.(lines);
    },
    [props.onBagChange],
  );
  const setBagOpen = useCallback(
    (open: boolean) => {
      setBagOpenInternal(open);
      props.onBagOpenChange?.(open);
    },
    [props.onBagOpenChange],
  );

  const shapes = useMemo(() => shoes.map((s) => ({ aspect: s.photo.width / s.photo.height, baseline: s.photo.baseline, contact: s.photo.contact })), [shoes]);
  const colours = useMemo(() => shoes.map((s) => (ledMode === "brand" && ledColor ? ledColor : s.ledColor ?? WARM)), [shoes, ledMode, ledColor]);
  const layout = useMemo(() => (size.w ? layoutWall(size.w, shapes) : null), [size.w, shapes]);
  const pose = useMemo(() => (layout && size.h ? restPose(layout, size.w, size.h) : null), [layout, size.w, size.h]);

  const focused: Shoe | null = focusIndex >= 0 ? shoes[focusIndex] : null;
  const focusedColour = focusIndex >= 0 ? colours[focusIndex] : WARM;
  const focusedInk = focused?.ledInk && ledMode === "shoe" ? focused.ledInk : contrastInk(focusedColour);

  // Size from the component's own box, never the window.
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setSize((s) => (s.w === Math.round(rect.width) && s.h === Math.round(rect.height) ? s : { w: Math.round(rect.width), h: Math.round(rect.height) }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Theme: fixed, or following the host's `dark` class.
  useEffect(() => {
    if (theme !== "auto") {
      setIsDark(theme === "dark");
      return;
    }
    const read = () => setIsDark(document.documentElement.classList.contains("dark"));
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [theme]);

  useEffect(() => {
    roomRef.current?.setTheme(isDark ? 0 : 1);
  }, [isDark]);

  // The engine. One per canvas. Cleanup keeps the context, so StrictMode's second run finds it alive.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || engineRef.current) return;
    let engine: Engine;
    try {
      engine = createEngine(canvas);
    } catch {
      setGlFailed(true);
      return;
    }
    engineRef.current = engine;
    const room = createRoom(engine, {
      torch: window.matchMedia("(pointer: fine)").matches,
      onPanelClear: () => setPanelShown(true),
    });
    roomRef.current = room;
    room.setTheme(isDark ? 0 : 1);
    const assets: RoomShoe[] = shoes.map((s, i) => ({
      id: s.id,
      aspect: s.photo.width / s.photo.height,
      baseline: s.photo.baseline,
      ledColor: colours[i],
      src: s.photo.src,
      large: s.photo.large,
      shadow: s.photo.shadow ?? { file: "", pad: 0.22, rects: [] },
    }));
    engine
      .load({
        shoes: assets,
        wall: { albedo: wall?.albedo ?? "/wall/painted-plaster-albedo.webp", normal: wall?.normal ?? "/wall/painted-plaster-normal.webp", detail: wall?.detail ?? "/wall/painted-plaster-detail.webp" },
        noise: wall?.noise ?? "/wall/blue-noise.png",
      })
      .then(() => setGlReady(true))
      .catch(() => setGlFailed(true));
    // shoes and colours are read once: a new set of shoes means a new canvas, by key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!layout || !glReady || !roomRef.current) return;
    layoutRef.current = layout;
    roomRef.current.setLayout(layout, size.w, size.h, Math.min(2, window.devicePixelRatio || 1));
  }, [layout, glReady, size.w, size.h]);

  const preload = useCallback((i: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    for (const k of [i - 1, i, i + 1]) {
      if (k < 0 || k >= shoes.length || loadedLarge.current.has(k)) continue;
      loadedLarge.current.add(k);
      void engine.useLarge(k).then(() => roomRef.current?.wake());
    }
  }, [shoes.length]);

  const resetBuying = useCallback(
    (shoe: Shoe) => {
      if (addedTimer.current) clearTimeout(addedTimer.current);
      addToken.current++;
      const carry = remembered && shoe.sizes.find((s) => s.eu === remembered && s.stock > 0) ? remembered : null;
      setChosen(carry);
      setPill(carry ? "ready" : "needs-size");
      const low = carry ? shoe.sizes.find((s) => s.eu === carry) : null;
      setReserved(low && low.stock <= 3 ? { kind: "stock", text: labels.onlyLeft(low.stock) } : { kind: "none" });
      setZoomed(false);
      setView(0);
    },
    [remembered, labels],
  );

  const writeUrl = useCallback(
    (slug: string | null) => {
      if (!syncUrl) return;
      const url = new URL(window.location.href);
      if (slug) url.searchParams.set(urlParam, slug);
      else url.searchParams.delete(urlParam);
      window.history.pushState({ floodlit: slug }, "", url);
    },
    [syncUrl, urlParam],
  );

  const openShoe = useCallback(
    (i: number, instant = false, fromHistory = false) => {
      const room = roomRef.current;
      const shoe = shoes[i];
      if (!shoe) return;
      preload(i);
      const previous = focusIndex;
      setAlong(previous >= 0);
      if (previous >= 0) {
        const n = shoes.length;
        const forward = (i - previous + n) % n <= n / 2;
        setTravel(forward ? 1 : -1);
      }
      setFocusIndex(i);
      setPanelShown(instant);
      setBoxInfo(room?.focusBox(i) ?? null);
      resetBuying(shoe);
      setLive(labels.nowViewing(shoe.name));
      room?.open(i, instant);
      if (!fromHistory) writeUrl(shoe.slug);
      onOpenChange?.(shoe.slug);
    },
    [shoes, focusIndex, preload, resetBuying, labels, writeUrl, onOpenChange],
  );

  const closeShoe = useCallback(
    (fromHistory = false) => {
      const i = focusIndex;
      if (i < 0) return;
      setPanelShown(false);
      setFocusIndex(-1);
      roomRef.current?.close();
      if (!fromHistory) writeUrl(null);
      onOpenChange?.(null);
      // Focus returns to the shoe that was open, once the wall is no longer inert.
      returnFocusTo.current = i;
    },
    [focusIndex, writeUrl, onOpenChange],
  );

  // A deep link, or a reload: open straight in focus, with no walk. Read after mount, so server markup stays stable.
  useEffect(() => {
    if (!glReady || !layout) return;
    const slug = (syncUrl ? new URLSearchParams(window.location.search).get(urlParam) : null) ?? props.openSlug ?? props.defaultOpenSlug ?? null;
    if (!slug) return;
    const i = shoes.findIndex((s) => s.slug === slug);
    if (i >= 0) openShoe(i, true, true);
    // Only the first time the room is ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [glReady, layout !== null]);

  // A controlled openSlug.
  useEffect(() => {
    if (props.openSlug === undefined || !glReady) return;
    const want = props.openSlug === null ? -1 : shoes.findIndex((s) => s.slug === props.openSlug);
    if (want !== focusIndex) {
      if (want < 0) closeShoe(true);
      else openShoe(want, false, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.openSlug]);

  // Browser back and forward. Our own state follows popstate: useSearchParams does not see replaceState (L-ZPDX).
  useEffect(() => {
    if (!syncUrl) return;
    const onPop = () => {
      const slug = new URLSearchParams(window.location.search).get(urlParam);
      if (!slug) closeShoe(true);
      else {
        const i = shoes.findIndex((s) => s.slug === slug);
        if (i >= 0 && i !== focusIndex) openShoe(i, false, true);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [syncUrl, urlParam, shoes, focusIndex, closeShoe, openShoe]);

  useEffect(() => {
    if (focusIndex < 0 && returnFocusTo.current >= 0) {
      linkRefs.current[returnFocusTo.current]?.focus({ preventScroll: true });
      returnFocusTo.current = -1;
    }
  }, [focusIndex]);

  useEffect(() => {
    roomRef.current?.setBag(bagOpen);
  }, [bagOpen]);

  // Esc order: zoom, then bag, then focus. Arrows walk along.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (zoomed) {
          setZoomed(false);
          roomRef.current?.closerLook(1);
        } else if (bagOpen) {
          setBagOpen(false);
        } else if (focusIndex >= 0) {
          closeShoe();
        } else {
          return;
        }
        e.preventDefault();
        return;
      }
      if (focusIndex < 0 || bagOpen) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[role="radiogroup"]')) return;
      const rtl = dir === "rtl";
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const forward = (e.key === "ArrowRight") !== rtl;
        const n = shoes.length;
        openShoe((focusIndex + (forward ? 1 : -1) + n) % n);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed, bagOpen, focusIndex, dir, shoes.length, closeShoe, openShoe, setBagOpen]);

  // Pointer on the room itself: the torch, the look-around, a neighbour, bare wall, and the zoom.
  const maxZoom = focused?.photo.maxZoom ?? 1.8;
  const onPointerMove = (e: React.PointerEvent) => {
    const room = roomRef.current;
    if (!room || !rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    room.pointer(x, y);
    if (focusIndex >= 0 && boxInfo && canvasRef.current) {
      const inside = x > boxInfo.x0 && x < boxInfo.x1 && y > boxInfo.y0 && y < boxInfo.y1;
      canvasRef.current.style.cursor = inside && maxZoom > 1.02 ? (zoomed ? "zoom-out" : "zoom-in") : "default";
      if (zoomed) room.closerLook(maxZoom, (x - boxInfo.x0) / (boxInfo.x1 - boxInfo.x0), (y - boxInfo.y0) / (boxInfo.y1 - boxInfo.y0), 8);
    }
  };
  const onCanvasClick = (e: React.MouseEvent) => {
    const room = roomRef.current;
    if (!room || !rootRef.current) return;
    const rect = rootRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (focusIndex < 0) return;
    if (boxInfo && x > boxInfo.x0 && x < boxInfo.x1 && y > boxInfo.y0 && y < boxInfo.y1) {
      if (maxZoom <= 1.02) return;
      if (zoomed) {
        setZoomed(false);
        room.closerLook(1);
      } else {
        setZoomed(true);
        room.closerLook(maxZoom, (x - boxInfo.x0) / (boxInfo.x1 - boxInfo.x0), (y - boxInfo.y0) / (boxInfo.y1 - boxInfo.y0), 8);
      }
      return;
    }
    const hit = room.pick(x, y);
    if (hit >= 0 && hit !== focusIndex) openShoe(hit);
    else if (hit < 0) closeShoe();
  };

  // Buying.
  const chooseSize = (eu: string) => {
    if (!focused) return;
    const s = focused.sizes.find((z) => z.eu === eu);
    if (!s || s.stock <= 0) return;
    if (addedTimer.current) clearTimeout(addedTimer.current);
    addToken.current++;
    setChosen(eu);
    setRemembered(eu);
    setPill("ready");
    setReserved(s.stock <= 3 ? { kind: "stock", text: labels.onlyLeft(s.stock) } : { kind: "none" });
  };

  const add = async () => {
    if (!focused) return;
    if (pill === "needs-size") {
      setTilePulse((n) => n + 1);
      setReserved({ kind: "hint", text: labels.chooseSizeFirst });
      roomRef.current?.pulse(focusIndex);
      tilesRef.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
      return;
    }
    // Two clicks in one frame reach here before the state has changed: only the first counts.
    if (addingNow.current) return;
    addingNow.current = true;
    const size = focused.sizes.find((s) => s.eu === chosen) as ShoeSize;
    const token = ++addToken.current;
    setPill("adding");
    setReserved({ kind: "none" });
    const started = performance.now();
    let problem: string | null = null;
    try {
      await onAddToBag?.(focused, size);
    } catch (error) {
      problem = error instanceof Error && error.message ? error.message : labels.couldNotAdd;
    }
    const left = 500 - (performance.now() - started);
    if (left > 0) await new Promise((r) => setTimeout(r, left));
    addingNow.current = false;
    if (token !== addToken.current) return;
    if (problem) {
      setPill("error");
      setReserved({ kind: "error", text: problem });
      return;
    }
    const key = `${focused.id}:${size.eu}`;
    const existing = bag.find((l) => l.key === key);
    const label = `${labels.size} ${unit.toUpperCase()} ${sizeLabel(size, unit)}`;
    setBag(
      existing
        ? bag.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l))
        : [...bag, { key, shoeId: focused.id, name: focused.name, image: focused.photo.src, sizeLabel: label, eu: size.eu, variantId: size.variantId, price: focused.price, currency: focused.currency, ledColor: focusedColour, qty: 1 }],
    );
    setPill("added");
    setReserved({ kind: "added" });
    setLive(labels.addedLive(focused.name));
    roomRef.current?.pulse(focusIndex);
    addedTimer.current = setTimeout(() => {
      setPill("another");
    }, 2400);
  };

  // The title fits by rule: it never overlaps the shoe and is never cut off.
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el || !boxInfo || !focused) return;
    const roomForWidth = Math.max(180, boxInfo.panelLeft - Math.max(16, size.w * 0.04) - 24);
    const roomForHeight = Math.max(36, boxInfo.y0 + (boxInfo.y1 - boxInfo.y0) * 0.14 - detailTop - 92);
    el.style.fontSize = "100px";
    const width = el.scrollWidth;
    setTitleSize(Math.max(22, Math.min(84, (100 * roomForWidth) / Math.max(1, width), roomForHeight * 0.92)));
    el.style.fontSize = "";
  }, [focused, boxInfo, size.w, detailTop]);

  useEffect(() => {
    if (panelShown) panelFirstRef.current?.focus({ preventScroll: true });
    // Only when the panel appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelShown]);

  const pillLabels: Record<PillState, string> = {
    "needs-size": labels.chooseSize,
    ready: labels.addToBag,
    adding: labels.adding,
    added: labels.inBag,
    error: labels.couldNotAdd,
    another: labels.addAnother,
  };

  const rootStyle = {
    "--fl-detail-top": `${detailTop}px`,
    "--fl-led": focusedColour,
    "--fl-led-ink": focusedInk,
    "--fl-panel-w": boxInfo ? `${size.w - boxInfo.panelLeft}px` : undefined,
  } as React.CSSProperties;

  return (
    <section ref={rootRef} className={`fl-root ${className ?? ""}`} data-fl-theme={isDark ? "night" : "day"} data-focus={focusIndex >= 0 || undefined} data-bag={bagOpen || undefined} data-gl={glReady && !glFailed ? "ready" : undefined} dir={dir} style={rootStyle} onPointerMove={onPointerMove} onPointerLeave={() => roomRef.current?.pointerLeft()}>
      <canvas ref={canvasRef} className="fl-canvas" onClick={onCanvasClick} aria-hidden="true" />

      <header className="fl-heading">
        {eyebrow ? <p className="fl-eyebrow">{eyebrow}</p> : null}
        {heading ? <h1 className="fl-h1">{heading}</h1> : null}
      </header>

      <ul className="fl-wall" inert={focusIndex >= 0 || undefined}>
        {shoes.map((shoe, i) => {
          const slot = layout?.slots[i];
          let cardStyle: React.CSSProperties = { visibility: "hidden" };
          let capStyle: React.CSSProperties = { visibility: "hidden" };
          if (slot && pose) {
            const [cx0, cy0] = screenAt(pose, size.w, size.h, slot.card.x, slot.card.y, SHOE_Z);
            const [cx1, cy1] = screenAt(pose, size.w, size.h, slot.card.x + slot.card.w, slot.card.y + slot.card.h, SHOE_Z);
            cardStyle = { left: cx0, top: cy0, width: cx1 - cx0, height: cy1 - cy0 };
            const [capL, capT] = screenAt(pose, size.w, size.h, slot.slab.x0, slot.captionY, 48);
            const [capR] = screenAt(pose, size.w, size.h, slot.slab.x1, slot.captionY, 48);
            capStyle = { left: capL + 2, top: capT, width: capR - capL - 4 };
          }
          return (
            <li key={shoe.id}>
              <a
                ref={(el) => {
                  linkRefs.current[i] = el;
                }}
                href={shoe.href}
                className="fl-link"
                onPointerEnter={() => {
                  roomRef.current?.hover(i);
                  preload(i);
                }}
                onPointerLeave={() => roomRef.current?.hover(-1)}
                onFocus={() => {
                  roomRef.current?.hover(i);
                  preload(i);
                }}
                onBlur={() => roomRef.current?.hover(-1)}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !glReady) return;
                  e.preventDefault();
                  openShoe(i);
                }}
              >
                <span className="fl-card" style={cardStyle}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="fl-poster" src={shoe.photo.src} srcSet={shoe.photo.srcSet} alt={shoe.photo.alt} width={shoe.photo.width} height={shoe.photo.height} decoding="async" fetchPriority={i < 5 ? "high" : undefined} draggable={false} />
                </span>
                <span className="fl-caption" style={capStyle}>
                  <span className="fl-caption-name">{shoe.name}</span>
                  <span className="fl-caption-price">{formatPrice(shoe.price, shoe.currency)}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>

      <p className="fl-hint">
        <span className="fl-hint-fine">{labels.hint}</span>
        <span className="fl-hint-touch">{labels.hintTouch}</span>
      </p>

      {focused ? (
        <div className="fl-focus" role="dialog" aria-modal="false" aria-label={focused.name} data-show={panelShown || undefined} data-along={along || undefined} style={{ "--fl-travel": dir === "rtl" ? -travel : travel } as React.CSSProperties}>
          <div className="fl-stage-top">
            <button ref={panelFirstRef} type="button" className="fl-back" style={{ "--i": 0 } as React.CSSProperties} onClick={() => closeShoe()}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                <path d={dir === "rtl" ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
              </svg>
              {labels.backToWall}
            </button>
            <h2 ref={titleRef} key={`t${focused.id}`} className="fl-title fl-rise" style={{ "--i": 1, fontSize: titleSize } as React.CSSProperties}>
              <span className="fl-title-mark" aria-hidden="true" />
              {focused.name}
            </h2>
          </div>

          <div className="fl-stage-foot fl-rise" style={{ "--i": 2 } as React.CSSProperties}>
            <button type="button" className="fl-icon-button" aria-label={dir === "rtl" ? labels.next : labels.previous} onClick={() => openShoe((focusIndex - 1 + shoes.length) % shoes.length)}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            {focused.views && focused.views.length > 1 ? (
              <div className="fl-views" role="group">
                {focused.views.map((v, k) => (
                  <button
                    key={v.label}
                    type="button"
                    className="fl-view"
                    aria-pressed={view === k}
                    onClick={() => {
                      setView(k);
                      setZoomed(false);
                      roomRef.current?.closerLook(v.zoom, v.x, v.y, 6);
                    }}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            ) : (
              <span className="fl-views-gap" />
            )}
            <button type="button" className="fl-icon-button" aria-label={dir === "rtl" ? labels.previous : labels.next} onClick={() => openShoe((focusIndex + 1) % shoes.length)}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <aside className="fl-panel" key={`p${focused.id}`}>
            <p className="fl-series fl-rise" style={{ "--i": 2 } as React.CSSProperties}>
              {[focused.series, focused.colourName].filter(Boolean).join(" · ")}
            </p>
            <p className="fl-price fl-rise" style={{ "--i": 3 } as React.CSSProperties}>
              {focused.compareAtPrice ? <s>{formatPrice(focused.compareAtPrice, focused.currency)}</s> : null}
              <span>{formatPrice(focused.price, focused.currency)}</span>
            </p>
            {focused.description ? (
              <p className="fl-desc fl-rise" style={{ "--i": 4 } as React.CSSProperties}>
                {focused.description}
              </p>
            ) : null}

            <div className="fl-size-head fl-rise" style={{ "--i": 5 } as React.CSSProperties}>
              <span id={`fl-size-${focused.id}`}>
                {labels.size}
                {chosen && chosen === remembered ? <em className="fl-your-size"> · {labels.yourSize}</em> : null}
              </span>
              {focused.sizes.some((s) => s.us) ? (
                <span className="fl-units" role="group" aria-label={labels.size}>
                  {(["eu", "us", "uk"] as SizeUnit[])
                    .filter((u) => u === "eu" || focused.sizes.some((s) => s[u]))
                    .map((u) => (
                      <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)}>
                        {u.toUpperCase()}
                      </button>
                    ))}
                </span>
              ) : null}
            </div>
            <div ref={tilesRef} className="fl-rise" style={{ "--i": 6 } as React.CSSProperties}>
              <SizeTiles sizes={focused.sizes} value={chosen} unit={unit} onChange={chooseSize} label={labels.size} soldOutLabel={labels.soldOut} pulse={tilePulse} />
            </div>

            <div className="fl-rise" style={{ "--i": 7 } as React.CSSProperties}>
              <AddToBagPill ref={pillRef} state={pill} labels={pillLabels} color={focusedColour} ink={focusedInk} onClick={add} />
              <p className="fl-reserved" data-kind={reserved.kind}>
                {reserved.kind === "added" ? (
                  <button type="button" className="fl-text-button" onClick={() => setBagOpen(true)}>
                    {labels.viewBag}
                  </button>
                ) : (
                  (reserved.text ?? " ")
                )}
              </p>
            </div>

            {focused.returnsNote ? (
              <details className="fl-details fl-rise" style={{ "--i": 8 } as React.CSSProperties}>
                <summary>{labels.materialsAndFit}</summary>
                <p>{focused.returnsNote}</p>
              </details>
            ) : null}
          </aside>
        </div>
      ) : null}

      <BagDrawer open={bagOpen} lines={bag} labels={labels} formatPrice={formatPrice} onClose={() => setBagOpen(false)} onChange={setBag} onCheckout={onCheckout} dir={dir} />

      <p className="fl-live" role="status" aria-live="polite">
        {live}
      </p>
    </section>
  );
}

export default Floodlit;
