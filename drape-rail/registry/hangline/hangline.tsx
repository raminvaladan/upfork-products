"use client";

// Hangline: a clothing rail for fashion stores. One room, two stations: the rail, and a tray of accessories
// beside it. The header never moves; the room pans between the stations.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
// the component brings its own styles: a stylesheet nothing imports is left out by UpFork's importer (P7)
import "./hangline.css";
import { AddToBagPill, BagDrawer, nudgeSizes, Price, SizeGuide, SizeTiles, Swatches } from "./buy";
import { DetailPanel, type View } from "./detail";
import { BagIcon, Chevron } from "./icons";
import { defaultFormatPrice, defaultLabels } from "./labels";
import { modeFor, roomGeometry, type Mode, type RoomGeometry } from "./layout";
import { RailMotion, wrapU } from "./motion";
import { lampAt, Room, type RoomHandle } from "./room";
import { Sheet, SheetHandle, trapTab, usePageLock } from "./sheets";
import { AccessoryPanel, Tray, TrayIntro } from "./tray";
import type { Accessory, BagLine, Colourway, Garment, HanglineLabels, HanglineProps } from "./types";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Fmt = (amount: number, currency: string) => string;
type Phase = "rail" | "opening" | "open" | "closing";
type Category = "clothing" | "accessories";

const OPEN_MS = 640; // the queue steps aside and the panel widens
const CLOSE_MS = 560;
const PAN_MS = 820;
const TRAY_WAIT_MS = 700; // the longest the pan waits for the tray's pictures on a slow connection

const prefersReduced = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const isReview = () => typeof window !== "undefined" && !!(window as unknown as { __HL_REVIEW__?: boolean }).__HL_REVIEW__;

function lineKey(slug: string, colour?: string, size?: string) {
  return [slug, colour ?? "", size ?? ""].join("|");
}

function decodeFirst(src?: string): Promise<void> {
  if (!src || typeof Image === "undefined") return Promise.resolve();
  const im = new Image();
  im.src = src;
  return Promise.race([im.decode().catch(() => undefined), new Promise<void>((r) => setTimeout(r, 900))]);
}

export default function Hangline(props: HanglineProps & { barExtra?: ReactNode }) {
  const { garments, accessories = [], theme = "auto", accent, still, wheel = "page" } = props;
  const loop = (props.loop ?? true) && garments.length > 2;
  const labels: HanglineLabels = { ...defaultLabels, ...props.labels };
  const fmt: Fmt = props.formatPrice ?? defaultFormatPrice;
  const syncParam = props.syncUrl ? (typeof props.syncUrl === "object" ? props.syncUrl.param : "piece") : null;

  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<RoomHandle>(null);
  const engineRef = useRef<RailMotion | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const accRef = useRef<HTMLElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);
  const [reduced] = useState(prefersReduced);
  // reduced motion: a change is a 160 ms dip through the wall's tone between two opaque states, never travel
  const dipRef = useRef<HTMLDivElement>(null);
  const dip = useCallback((change: () => void) => {
    const el = dipRef.current;
    if (!el || typeof el.animate !== "function") return change();
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 80, easing: "linear", fill: "forwards" }).onfinish = () => {
      change();
      requestAnimationFrame(() => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 80, easing: "linear", fill: "forwards" }));
    };
  }, []);

  // where the component starts: a still for review, or the host's choice. The address bar is read after
  // hydration (below): the server, prerendering the page, cannot see it, and the first render on the client
  // must be the server's (a deep link failed hydration in StrictMode, P7, LESSONS 65).
  const initial = useMemo(() => {
    const slug: string | null = props.openSlug ?? props.defaultOpenSlug ?? null;
    const gi = slug ? garments.findIndex((g) => g.slug === slug) : -1;
    const ai = slug ? accessories.findIndex((a) => a.slug === slug) : -1;
    return { gi, ai };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // a deep link (?piece=slug), applied once, after hydration and before the first paint
  const urlStart = useRef<number | null>(null);
  const startIndex = Math.max(0, Math.min(garments.length - 1, still?.index ?? (initial.gi >= 0 ? initial.gi : 0)));

  const [width, setWidth] = useState<number | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  // the scene's box, with the layout it was measured in (the root's data-mode and data-short at the time)
  const [scene, setScene] = useState<{ w: number; h: number; layout: string } | null>(null);
  const measureRef = useRef<() => void>(() => undefined);
  const [shown, setShown] = useState(startIndex);
  const [phase, setPhase] = useState<Phase>(still?.open || initial.gi >= 0 ? "open" : "rail");
  const [view, setView] = useState<View>(still?.view ?? "worn");
  const [zoom, setZoom] = useState(false);
  const [category, setCategoryState] = useState<Category>(props.category ?? still?.category ?? (initial.ai >= 0 ? "accessories" : "clothing"));
  const [chosen, setChosen] = useState<number | null>(still?.chosen ?? (initial.ai >= 0 ? initial.ai : null));
  const [accPhase, setAccPhase] = useState<Phase>(still?.chosen != null || initial.ai >= 0 ? "open" : "rail");
  const [guide, setGuide] = useState(!!still?.sizeGuide);
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const [bagOpen, setBagOpen] = useState(!!still?.bag);
  const [sizes, setSizes] = useState<Record<string, string | null>>(() => (still?.size ? { [garments[startIndex].id]: still.size } : {}));
  const [colours, setColours] = useState<Record<string, number>>({});
  const [variants, setVariants] = useState<Record<string, string | null>>({});
  const [ownBag, setOwnBag] = useState<BagLine[]>(() => (still?.bag ? demoBag(garments, accessories) : []));
  const [ownSaved, setOwnSaved] = useState<string[]>([]);
  const bag = props.bag ?? ownBag;
  const saved = props.saved ?? ownSaved;
  const pushed = useRef(false);
  const category$ = props.category ?? category;

  useIsoLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const rr = el.getBoundingClientRect();
      setWidth(rr.width);
      // the room's height for the landscape rule: the component's own, but never more than the window's
      setHeight(Math.min(rr.height || window.innerHeight, window.innerHeight));
      if (sceneRef.current) {
        const r = sceneRef.current.getBoundingClientRect();
        const layout = `${el.dataset.mode}|${el.dataset.short ?? ""}`;
        setScene((old) => (old && old.layout === layout && Math.abs(old.w - r.width) < 0.5 && Math.abs(old.h - r.height) < 0.5 ? old : { w: r.width, h: r.height, layout }));
      }
    };
    measureRef.current = measure;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (sceneRef.current) ro.observe(sceneRef.current);
    return () => ro.disconnect();
  }, []);

  // A landscape phone or a short, wide box takes the side-by-side layout, scene left and card right
  const landscape = width != null && height != null && width >= 560 && width < 1100 && width / height >= 1.6;
  const mode: Mode = width == null ? "wide" : landscape ? "wide" : modeFor(width);
  const short = mode === "wide" && height != null && height < 720;
  const phone = mode === "phone";
  // The room is laid out only from a scene measured in the layout it will be drawn in. The first measurement
  // of a phone is made in the server's wide layout: drawing the room from it cost a whole render of every
  // piece, thrown away a moment later (P6: about 330 ms with a 4x slower CPU). Instead the scene is measured
  // again as soon as the measured mode is in the page, before it paints.
  const layoutKey = `${mode}|${short ? "true" : ""}`;
  const g = useMemo(() => (scene && scene.w > 0 && scene.layout === layoutKey ? roomBox(scene.w, scene.h, mode, loop ? garments.length - 2 : Infinity) : null), [scene, mode, layoutKey, loop, garments.length]);
  useIsoLayoutEffect(() => {
    if (scene && scene.layout !== layoutKey) measureRef.current();
  }, [scene, layoutKey]);

  useIsoLayoutEffect(() => {
    if (still || props.openSlug || props.defaultOpenSlug || !syncParam) return;
    const slug = new URLSearchParams(window.location.search).get(syncParam);
    if (!slug) return;
    const gi = garments.findIndex((x) => x.slug === slug);
    const ai = accessories.findIndex((x) => x.slug === slug);
    if (gi >= 0) {
      urlStart.current = gi;
      engineRef.current?.goTo(gi);
      setShown(gi);
      setPhase("open");
    } else if (ai >= 0 && props.category == null) {
      setCategoryState("accessories");
      setChosen(ai);
      setAccPhase("open");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the rail's motion: one engine for the component's life
  useEffect(() => {
    const m = new RailMotion(urlStart.current ?? startIndex, {
      count: garments.length,
      loop,
      reduced,
      onFrame: (mm) => roomRef.current?.paint(mm),
      onIndex: (i) => setShown(i),
      onDip: (jump) => dip(jump),
    });
    if (still?.hover != null) {
      const i = loop ? (startIndex + 1 + still.hover) % garments.length : startIndex + 1 + still.hover;
      if (i < garments.length) {
        m.hover[i] = 1;
        m.hoverTarget[i] = 1;
      }
    }
    if (phase === "open" || urlStart.current != null) m.setAside(true, true);
    engineRef.current = m;
    if (isReview()) (window as unknown as { __hl: RailMotion }).__hl = m;
    roomRef.current?.paint(m);
    return () => m.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [garments.length, loop]);

  useIsoLayoutEffect(() => {
    if (g && engineRef.current) roomRef.current?.paint(engineRef.current);
  }, [g, colours]);

  const colourOf = useCallback((gm: Garment) => gm.colourways[Math.min(colours[gm.id] ?? 0, gm.colourways.length - 1)], [colours]);
  const garment = garments[shown];
  const cw = colourOf(garment);
  const setSizeFor = useCallback((id: string, s: string) => setSizes((o) => ({ ...o, [id]: s })), []);
  const setColourFor = useCallback((id: string, i: number) => setColours((o) => ({ ...o, [id]: i })), []);

  const announce = useCallback((text: string) => {
    const el = liveRef.current;
    if (!el) return;
    el.textContent = "";
    window.setTimeout(() => (el.textContent = text), 30);
  }, []);
  useEffect(() => {
    if (phase !== "rail" || category$ !== "clothing") return;
    const gm = garments[shown];
    announce(labels.live(shown + 1, garments.length, gm.name, fmt(gm.price, gm.currency)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  // ------------------------------------------------------------ the bag
  const setBag = useCallback(
    (next: BagLine[]) => {
      if (!props.bag) setOwnBag(next);
      props.onBagChange?.(next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.bag, props.onBagChange],
  );
  const bagRef = useRef(bag);
  bagRef.current = bag;
  const addLine = useCallback(
    async (item: Garment | Accessory, kind: "garment" | "accessory", colour: Colourway | null, size: string) => {
      const acc = kind === "accessory" ? (item as Accessory) : null;
      const sizeObj = colour ? (colour.sizes.find((s) => s.label === size) ?? { label: size, stock: 1 }) : (acc?.variants?.options.find((s) => s.label === size) ?? { label: size, stock: 1 });
      if (props.onAddToBag) await props.onAddToBag(item, { colour: colour?.name, size: sizeObj });
      else await new Promise((r) => setTimeout(r, 380)); // the demo's own bag: a short wait, as a real one has
      const lineSize = acc && !acc.variants ? undefined : size;
      const key = lineKey(item.slug, colour?.name, lineSize);
      const lines = bagRef.current;
      const found = lines.find((l) => l.key === key);
      const thumb = colour ? colour.photo : acc!.photo;
      const next = found
        ? lines.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l))
        : [...lines, { key, kind, slug: item.slug, name: item.name, price: item.price, currency: item.currency, colour: colour?.name, size: lineSize, quantity: 1, thumb: { src: thumb.src, width: thumb.width, height: thumb.height } }];
      setBag(next);
      announce(`${item.name}: ${labels.inYourBag}`);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.onAddToBag, setBag, announce],
  );
  const inBag = (slug: string, colour?: string, size?: string | null) => bag.some((l) => l.key === lineKey(slug, colour, size ?? undefined));
  const toggleSaved = (slug: string) => {
    const next = saved.includes(slug) ? saved.filter((s) => s !== slug) : [...saved, slug];
    if (!props.saved) setOwnSaved(next);
    props.onSavedChange?.(next);
  };

  // ------------------------------------------------------------ opening and closing a piece
  const timer = useRef(0);
  const setUrl = useCallback(
    (slug: string | null) => {
      if (!syncParam || typeof window === "undefined") return;
      const u = new URL(window.location.href);
      if (slug) {
        u.searchParams.set(syncParam, slug);
        window.history.pushState({ ...(window.history.state ?? {}), hangline: slug }, "", u);
        pushed.current = true;
      } else {
        u.searchParams.delete(syncParam);
        window.history.replaceState(window.history.state, "", u);
      }
    },
    [syncParam],
  );

  const openPiece = useCallback(
    (fromUrl = false) => {
      const m = engineRef.current;
      if (!m || phase === "open" || phase === "opening") return;
      const i = m.indexAt(m.target);
      if (i !== m.indexAt(m.pos)) m.goTo(i);
      m.setHover(null);
      m.setAside(true);
      setZoom(false);
      setView("worn");
      setPhase(reduced ? "open" : "opening");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setPhase("open"), reduced ? 0 : OPEN_MS);
      props.onOpenChange?.(garments[i].slug);
      if (!fromUrl) setUrl(garments[i].slug);
      // in a host page, the open piece is brought fully into view, below the host's own header (detailTop)
      const r = rootRef.current?.getBoundingClientRect();
      const top = props.detailTop ?? 0;
      if (r && !phone && (r.top < top - 1 || r.bottom > window.innerHeight + 1)) window.scrollBy({ top: r.top - top, behavior: reduced ? "auto" : "smooth" });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, reduced, setUrl],
  );

  const closePiece = useCallback(
    (fromUrl = false) => {
      const m = engineRef.current;
      if (!m || phase === "rail" || phase === "closing") return;
      setZoom(false);
      setGuide(false);
      m.setAside(false);
      setPhase(reduced ? "rail" : "closing");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setPhase("rail");
        rootRef.current?.querySelector<HTMLElement>(`.hl-piece[data-i="${Math.round(m.target)}"]`)?.focus({ preventScroll: true });
      }, reduced ? 0 : CLOSE_MS);
      props.onOpenChange?.(null);
      if (!fromUrl) {
        if (pushed.current && syncParam) {
          pushed.current = false;
          window.history.back();
        } else setUrl(null);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, reduced, setUrl, syncParam],
  );

  // focus moves into the detail when it opens; its first control is its way back
  useEffect(() => {
    if (phase === "opening") detailRef.current?.querySelector<HTMLElement>(".hl-back")?.focus({ preventScroll: true });
  }, [phase]);

  // ------------------------------------------------------------ the tray
  const accTimer = useRef(0);
  const choose = useCallback(
    async (i: number | null, fromUrl = false) => {
      if (i == null) {
        if (chosen == null) return;
        setAccPhase(reduced ? "rail" : "closing");
        window.clearTimeout(accTimer.current);
        const was = chosen;
        accTimer.current = window.setTimeout(() => {
          setChosen(null);
          setAccPhase("rail");
          rootRef.current?.querySelectorAll<HTMLElement>(".hl-tray-link")[was]?.focus({ preventScroll: true });
        }, reduced ? 0 : 420);
        if (!fromUrl) {
          if (pushed.current && syncParam) {
            pushed.current = false;
            window.history.back();
          } else setUrl(null);
        }
        return;
      }
      const a = accessories[i];
      await decodeFirst(a.gallery[0]?.src ?? a.photo.src); // the panel enters with its picture decoded
      const was = chosen;
      setChosen(i);
      if (was == null) {
        setAccPhase(reduced ? "open" : "opening");
        window.clearTimeout(accTimer.current);
        accTimer.current = window.setTimeout(() => setAccPhase("open"), reduced ? 0 : 560);
        if (!fromUrl) setUrl(a.slug);
      } else if (syncParam && !fromUrl) {
        const u = new URL(window.location.href);
        u.searchParams.set(syncParam, a.slug);
        window.history.replaceState(window.history.state, "", u);
      }
    },
    [accessories, chosen, reduced, setUrl, syncParam],
  );

  useEffect(() => {
    if (accPhase === "opening") accRef.current?.querySelector<HTMLElement>(".hl-back")?.focus({ preventScroll: true });
  }, [accPhase]);

  // The tray's pictures are not part of the first view (P6): they load when the shopper heads for the tray
  // (hover, focus or touch on the switch, or a piece's detail, where "wear it with" leads there). The pan
  // waits until they are decoded, at most TRAY_WAIT_MS, so the tray arrives whole, never drawn in pieces.
  const [trayWanted, setTrayWanted] = useState(false);
  const trayOn = trayWanted || category$ === "accessories";
  const trayReady = useRef(false);
  const trayWait = useRef<{ go: () => void; timer: number } | null>(null);
  const [pendingCategory, setPendingCategory] = useState<Category | null>(null);
  const wantTray = useCallback(() => setTrayWanted(true), []);
  const onTrayReady = useCallback(() => {
    trayReady.current = true;
    const w = trayWait.current;
    if (!w) return;
    window.clearTimeout(w.timer);
    w.go();
  }, []);
  useEffect(() => {
    // once the detail has opened, and the browser is idle: the tray's first raster stays out of the opening
    if (phase !== "open" || trayWanted) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (!w.requestIdleCallback) {
      const t = window.setTimeout(() => setTrayWanted(true), 400);
      return () => window.clearTimeout(t);
    }
    const id = w.requestIdleCallback(() => setTrayWanted(true), { timeout: 2000 });
    return () => w.cancelIdleCallback?.(id);
  }, [phase, trayWanted]);
  useEffect(() => () => window.clearTimeout(trayWait.current?.timer), []);
  const switchRef = useRef<(c: Category) => void>(() => undefined);

  const setCategory = useCallback(
    (c: Category) => {
      if (trayWait.current && c !== "accessories") {
        window.clearTimeout(trayWait.current.timer);
        trayWait.current = null;
        setPendingCategory(null);
      }
      if (c === category$) return;
      if (c === "accessories" && accessories.length && !trayReady.current) {
        setTrayWanted(true);
        setPendingCategory("accessories");
        if (trayWait.current) return;
        const go = () => {
          trayWait.current = null;
          setPendingCategory(null);
          switchRef.current("accessories");
        };
        trayWait.current = { go, timer: window.setTimeout(go, TRAY_WAIT_MS) };
        return;
      }
      switchRef.current(c);
    },
    [category$, accessories.length],
  );

  const switchCategory = useCallback(
    (c: Category) => {
      if (c === category$) return;
      if (c === "accessories" && phase !== "rail") closePiece();
      if (c === "clothing" && chosen != null) {
        setChosen(null);
        setAccPhase("rail");
      }
      if (reduced) dip(() => setCategoryState(c));
      else setCategoryState(c);
      props.onCategoryChange?.(c);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [category$, phase, chosen, closePiece, reduced, dip],
  );
  switchRef.current = switchCategory;
  const chooseRef = useRef(choose);
  chooseRef.current = choose;

  const wearWith = useCallback(
    (a: Accessory) => {
      const i = accessories.findIndex((x) => x.id === a.id);
      // the piece is chosen part way through the pan, which may wait for the tray's pictures first
      const then = () => window.setTimeout(() => chooseRef.current(i), reduced ? 0 : PAN_MS * 0.6);
      const waiting = !trayReady.current && accessories.length > 0;
      setCategory("accessories");
      if (waiting && trayWait.current) {
        const go = trayWait.current.go;
        trayWait.current.go = () => {
          go();
          then();
        };
        const w = trayWait.current;
        window.clearTimeout(w.timer);
        w.timer = window.setTimeout(w.go, TRAY_WAIT_MS);
      } else then();
    },
    [accessories, reduced, setCategory],
  );

  // browser back and forward: the URL says what is open (L-ZPDX: our own state, synced here)
  useEffect(() => {
    if (!syncParam) return;
    const onPop = () => {
      pushed.current = false;
      const slug = new URLSearchParams(window.location.search).get(syncParam);
      const gi = slug ? garments.findIndex((x) => x.slug === slug) : -1;
      const ai = slug ? accessories.findIndex((x) => x.slug === slug) : -1;
      if (gi >= 0) {
        engineRef.current?.goTo(gi);
        if (category$ !== "clothing") setCategory("clothing");
        openPiece(true);
      } else if (ai >= 0) {
        if (category$ !== "accessories") setCategory("accessories");
        choose(ai, true);
      } else {
        if (phase !== "rail") closePiece(true);
        if (chosen != null) choose(null, true);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [syncParam, garments, accessories, category$, phase, chosen, openPiece, closePiece, choose, setCategory]);

  // the host can drive the open piece too
  useEffect(() => {
    if (props.openSlug === undefined) return;
    const gi = props.openSlug ? garments.findIndex((x) => x.slug === props.openSlug) : -1;
    if (gi >= 0 && phase === "rail") {
      engineRef.current?.goTo(gi);
      openPiece(true);
    } else if (gi < 0 && phase !== "rail") closePiece(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.openSlug]);

  // ------------------------------------------------------------ the rail's input
  const go = useCallback((n: number) => engineRef.current?.go(n), []);
  const onPiecePointer = useCallback(
    (i: number | null) => {
      const m = engineRef.current;
      if (!m || m.dragging || phase !== "rail") return;
      // only a queued piece: its place counted from where the rail is heading, round the seam on an endless rail
      m.setHover(i != null && (m.loop ? wrapU(i - m.target, m.count) : i - m.target) > 0.6 ? i : null);
    },
    [phase],
  );
  const dragged = useRef(false);
  const onPieceClick = useCallback(
    (i: number, e: React.MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // the browser opens the link
      e.preventDefault();
      if (dragged.current) return;
      const m = engineRef.current;
      if (!m || phase !== "rail") return;
      if (i === m.indexAt(m.target)) openPiece();
      else {
        m.setHover(null);
        m.bring(i);
      }
    },
    [phase, openPiece],
  );
  useRailInput(sceneRef, engineRef, dragged, g, wheel, category$ === "clothing" && phase === "rail");

  // a click on the bare wall closes the piece
  const onSceneClick = useCallback(
    (e: React.MouseEvent) => {
      if (phase !== "open") return;
      if ((e.target as HTMLElement).closest(".hl-piece")) return;
      closePiece();
    },
    [phase, closePiece],
  );

  // keys: arrows move the rail (or the tray's choice); Esc closes the innermost thing first
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.key === "Home" || e.key === "End") && category$ === "clothing" && phase === "rail") {
        engineRef.current?.goTo(e.key === "Home" ? 0 : garments.length - 1);
        e.preventDefault();
        return;
      }
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const step = (e.key === "ArrowRight" ? 1 : -1) * (props.dir === "rtl" ? -1 : 1);
      if (category$ === "clothing" && phase === "rail") {
        go(step);
        e.preventDefault();
      } else if (category$ === "accessories" && chosen != null) {
        choose((chosen + step + accessories.length) % accessories.length);
        e.preventDefault();
      }
    },
    [props.dir, phase, chosen, category$, go, choose, accessories.length, garments.length],
  );

  // Esc closes the innermost thing first: zoom, size guide, bag, then the piece or the tray's panel. It listens
  // on the document while something is open: a click on a picture leaves focus on the page's body, and the
  // component's own key handler would never hear it.
  const escape = useRef<() => boolean>(() => false);
  escape.current = () => {
    if (zoom) setZoom(false);
    else if (guide) setGuide(false);
    else if (bagOpen) setBagOpen(false);
    else if (phase === "open" || phase === "opening") closePiece();
    else if (chosen != null) choose(null);
    else return false;
    return true;
  };
  const somethingOpen = zoom || guide || bagOpen || phase === "open" || phase === "opening" || chosen != null;
  useEffect(() => {
    if (!somethingOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (escape.current()) e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [somethingOpen]);

  usePageLock(phone && (phase === "open" || phase === "opening"));

  // ------------------------------------------------------------ render
  const lampRaw = g ? lampAt(g) : { x: 0, y: 0 };
  const lamp = g && props.dir === "rtl" ? { x: g.stageW - lampRaw.x, y: lampRaw.y } : lampRaw;
  const style = {
    // the accent is the stylesheet's own unless the host sets one (polish: a brass note in the Gallery look)
    ...(accent ? { "--hl-accent": accent } : {}),
    "--hl-pan-ms": `${reduced ? 0 : PAN_MS}ms`,
    ...(props.wall?.src ? { "--hl-wall-src": `url(${props.wall.src})` } : {}),
    ...(props.detailTop != null ? { "--hl-detail-top": `${props.detailTop}px` } : {}),
  } as CSSProperties;
  const railPanel = phase === "rail" || phase === "closing" || phase === "opening";
  const detail = phase !== "rail";
  const a = chosen != null ? accessories[chosen] : null;
  const gSize = sizes[garment.id] ?? (cw.sizes.length === 1 ? cw.sizes[0].label : null);
  const aSize = a ? (a.variants ? (variants[a.id] ?? null) : null) : null;

  return (
    <div
      ref={rootRef}
      className={["hl", props.className].filter(Boolean).join(" ")}
      data-mode={mode}
      data-unmeasured={width == null ? true : undefined}
      data-narrow={width != null && width < 384 ? true : undefined}
      data-short={short || undefined}
      data-theme={theme}
      data-phase={phase}
      data-open={phase === "opening" || phase === "open" || undefined}
      data-category={category$}
      data-bag={bagOpen || undefined}
      data-reduced={reduced || undefined}
      dir={props.dir}
      style={style}
      onKeyDown={onKeyDown}
    >
      <TopBar storeName={props.storeName} category={pendingCategory ?? category$} setCategory={setCategory} onIntent={wantTray} labels={labels} bagCount={bag.reduce((n, l) => n + l.quantity, 0)} onBag={() => setBagOpen(true)} extra={props.barExtra} />
      <div className="hl-body">
        <div className="hl-wallbg" aria-hidden="true" style={{ "--lx": `${lamp.x}px`, "--ly": `${lamp.y}px` } as CSSProperties}>
          <div className="hl-wall-relief" />
          <div className="hl-wall-light" />
          <div className="hl-wall-lamp" />
        </div>
        <div className="hl-station hl-station-rail" inert={category$ !== "clothing" ? true : undefined}>
          <section ref={sceneRef} className="hl-scene" aria-roledescription="carousel" aria-label={labels.rail} tabIndex={-1} onClick={onSceneClick} onPointerDown={(e) => !(e.target as HTMLElement).closest("a, button") && sceneRef.current?.focus({ preventScroll: true })}>
            {/* start: where the rail first stands, deep link included (the room mounts only once measured, after the
                address is read); a value that never changes after that, so a step does not re-render the room */}
            {g ? <Room g={g} garments={garments} colourOf={colourOf} colourKey={JSON.stringify(colours)} fmt={fmt} handle={roomRef} onPiecePointer={onPiecePointer} onPieceClick={onPieceClick} rtl={props.dir === "rtl"} start={urlStart.current ?? startIndex} loop={loop} rest={mode === "phone" ? "move" : "load"} /> : null}
            <Fallback garments={garments} colourOf={colourOf} fmt={fmt} label={labels.rail} />
          </section>
          {railPanel ? (
            <RailPanel
              garments={garments}
              index={shown}
              colourOf={colourOf}
              colours={colours}
              setColourFor={setColourFor}
              sizes={sizes}
              setSizeFor={setSizeFor}
              labels={labels}
              fmt={fmt}
              heading={props.heading}
              eyebrow={props.eyebrow}
              onStep={go}
              loop={loop}
              onOpen={() => openPiece()}
              reduced={reduced}
              leaving={phase === "opening"}
              entering={phase === "closing"}
              inBag={(gm, c, s) => inBag(gm.slug, c.name, s)}
              onAdd={(gm, c, s) => addLine(gm, "garment", c, s)}
            />
          ) : null}
          {detail ? (
            <DetailPanel
              panelRef={detailRef}
              garment={garment}
              cw={cw}
              colour={colours[garment.id] ?? 0}
              setColour={(i) => setColourFor(garment.id, i)}
              view={view}
              setView={setView}
              labels={labels}
              fmt={fmt}
              accessories={accessories}
              size={sizes[garment.id] ?? null}
              setSize={(s) => setSizeFor(garment.id, s)}
              inBag={inBag(garment.slug, cw.name, gSize)}
              onAdd={() => addLine(garment, "garment", cw, gSize as string)}
              saved={saved.includes(garment.slug)}
              onSave={() => toggleSaved(garment.slug)}
              onGuide={() => setGuide(true)}
              onClose={() => closePiece()}
              onWearWith={wearWith}
              zoom={zoom}
              setZoom={setZoom}
              phase={phase}
              phone={phone}
              reduced={reduced}
              handle={phone ? <SheetHandle onClose={() => closePiece()} /> : null}
              onKeyDown={(e) => phone && trapTab(e, detailRef.current)}
            />
          ) : null}
        </div>
        <div className="hl-station hl-station-tray" data-chosen={a ? true : undefined} data-acc-phase={accPhase} inert={category$ !== "accessories" ? true : undefined}>
          <section className="hl-tray-scene" aria-label={labels.accessories} onClick={(e) => a && !(e.target as HTMLElement).closest(".hl-tray-link") && choose(null)}>
            {trayOn ? <Tray accessories={accessories} chosen={chosen} onChoose={(i) => choose(i)} labels={labels} fmt={fmt} tray={props.tray} onReady={onTrayReady} /> : null}
          </section>
          {a ? (
            <AccessoryPanel
              panelRef={accRef}
              a={a}
              index={chosen!}
              total={accessories.length}
              labels={labels}
              fmt={fmt}
              variant={aSize}
              setVariant={(v) => setVariants((o) => ({ ...o, [a.id]: v }))}
              inBag={inBag(a.slug, undefined, a.variants ? aSize : undefined)}
              onAdd={() => addLine(a, "accessory", null, a.variants ? (aSize as string) : "one")}
              saved={saved.includes(a.slug)}
              onSave={() => toggleSaved(a.slug)}
              onClose={() => choose(null)}
              phase={accPhase}
              phone={phone}
              handle={phone ? <SheetHandle onClose={() => choose(null)} /> : null}
              onKeyDown={(e) => phone && trapTab(e, accRef.current)}
            />
          ) : (
            <TrayIntro labels={labels} heading={labels.trayHeading} line={labels.trayLine} />
          )}
        </div>
      </div>
      {garment.sizeChart ? (
        <Sheet open={guide} onClose={() => setGuide(false)} label={labels.sizeGuide} kind="guide" phone={phone} closeLabel={labels.close}>
          <SizeGuide garment={garment} chart={garment.sizeChart} labels={labels} unit={unit} setUnit={setUnit} />
        </Sheet>
      ) : null}
      <Sheet open={bagOpen} onClose={() => setBagOpen(false)} label={labels.yourBag} kind="bag" phone={phone} closeLabel={labels.close}>
        <BagDrawer
          lines={bag}
          labels={labels}
          fmt={fmt}
          onQty={(key, q) => setBag(bag.map((l) => (l.key === key ? { ...l, quantity: q } : l)))}
          onRemove={(key) => setBag(bag.filter((l) => l.key !== key))}
          onCheckout={props.onCheckout}
        />
      </Sheet>
      <div ref={dipRef} className="hl-dip" aria-hidden="true" />
      <p ref={liveRef} className="hl-sr" aria-live="polite" />
    </div>
  );
}

/** Without JavaScript (and for crawlers): a row of the pieces in front of the wall, each a link with its
 * price, that scrolls sideways and snaps. Shown by `@media (scripting: none)` alone, with no inline script
 * (L-DDAQ). */
function Fallback({ garments, colourOf, fmt, label }: { garments: Garment[]; colourOf: (g: Garment) => Colourway; fmt: Fmt; label: string }) {
  return (
    <ul className="hl-fallback" aria-label={label}>
      {garments.map((gm) => {
        const ph = colourOf(gm).photo;
        return (
          <li key={gm.id}>
            <a href={gm.href}>
              <img src={ph.src} srcSet={ph.srcSet} sizes="40vw" width={ph.width} height={ph.height} alt={ph.alt} loading="lazy" decoding="async" />
              <span className="hl-fallback-name">{gm.name}</span>
              <span className="hl-fallback-price">{fmt(gm.price, gm.currency)}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** The scene covers the whole body on wide and stacked screens, so the panel sits on the same wall with no
 * seam; the rail and its pieces are placed in the room's own share of it. */
function roomBox(w: number, h: number, mode: Mode, maxVisible: number): RoomGeometry {
  if (mode === "wide") return roomGeometry(w * 0.6, h, mode, w, h, maxVisible);
  if (mode === "stacked") return roomGeometry(w, h * 0.6, mode, w, h, maxVisible);
  return roomGeometry(w, h, mode, w, h, maxVisible);
}

// ---------------------------------------------------------------- top bar

function TopBar({ storeName, category, setCategory, onIntent, labels, bagCount, onBag, extra }: {
  storeName?: ReactNode; category: Category; setCategory: (c: Category) => void; onIntent: () => void; labels: HanglineLabels; bagCount: number; onBag: () => void; extra?: ReactNode;
}) {
  const navRef = useRef<HTMLElement>(null);
  const [line, setLine] = useState<{ x: number; w: number } | null>(null);
  useIsoLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const place = () => {
      const btn = nav.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (btn) setLine({ x: btn.offsetLeft, w: btn.offsetWidth });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [category]);
  return (
    <header className="hl-bar">
      <div className="hl-bar-store">{storeName}</div>
      <nav ref={navRef} className="hl-switch" aria-label="Category">
        <button type="button" aria-pressed={category === "clothing"} className="hl-switch-item" onClick={() => setCategory("clothing")}>
          {labels.clothing}
        </button>
        <button type="button" aria-pressed={category === "accessories"} className="hl-switch-item" onPointerEnter={onIntent} onPointerDown={onIntent} onFocus={onIntent} onClick={() => setCategory("accessories")}>
          {labels.accessories}
        </button>
        <span className="hl-switch-line" aria-hidden="true" style={line ? { transform: `translateX(${line.x}px) scaleX(${line.w})` } : { opacity: 0 }} />
      </nav>
      <div className="hl-bar-end">
        {extra}
        <button type="button" className="hl-bag-button" onClick={onBag}>
          <BagIcon />
          <span>{labels.yourBag}</span>
          {bagCount > 0 ? (
            <span className="hl-bag-count">
              <span className="hl-sr">, </span>
              {bagCount}
            </span>
          ) : null}
        </button>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------- the rail's panel

function RailPanel({ garments, index, colourOf, colours, setColourFor, sizes, setSizeFor, labels, fmt, heading, eyebrow, onStep, onOpen, reduced, leaving, entering, inBag, onAdd, loop }: {
  garments: Garment[]; index: number; colourOf: (g: Garment) => Colourway; colours: Record<string, number>;
  setColourFor: (id: string, i: number) => void; sizes: Record<string, string | null>; setSizeFor: (id: string, s: string) => void;
  labels: HanglineLabels; fmt: Fmt; heading?: ReactNode; eyebrow?: ReactNode; onStep: (n: number) => void; onOpen: () => void; reduced: boolean; loop: boolean;
  leaving: boolean; entering: boolean; inBag: (g: Garment, c: Colourway, size: string | null) => boolean; onAdd: (g: Garment, c: Colourway, size: string) => Promise<void>;
}) {
  // The words change when the move passes its middle: the old ones go up and out in 120 ms, the new ones come
  // up in 180 ms. The block keeps its size (fixed in the styles), so nothing reflows while it changes.
  const [displayed, setDisplayed] = useState(index);
  const want = useRef(index);
  want.current = index;
  const swapRef = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const busy = useRef(false);
  const [, setTick] = useState(0);
  useEffect(() => {
    if (index === displayed || busy.current) return;
    const el = swapRef.current;
    if (!el || reduced || typeof el.animate !== "function") {
      setDisplayed(index);
      return;
    }
    busy.current = true;
    // on an endless rail, 14 to 1 is a step on: the number rolls the way the rail went, the shorter way round
    const n = garments.length;
    const ahead = (((index - displayed) % n) + n) % n;
    const up = loop ? (ahead <= n / 2 ? 1 : -1) : index > displayed ? 1 : -1;
    const out = el.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${-10 * up}px)`, opacity: 0 }], { duration: 120, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
    numRef.current?.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${-8 * up}px)`, opacity: 0 }], { duration: 120, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
    out.onfinish = () => {
      setDisplayed(want.current);
      requestAnimationFrame(() => {
        el.animate([{ transform: `translateY(${12 * up}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 180, easing: "cubic-bezier(0,0,.2,1)" });
        numRef.current?.getAnimations().forEach((x) => x.cancel());
        numRef.current?.animate([{ transform: `translateY(${10 * up}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 180, easing: "cubic-bezier(0,0,.2,1)" });
        out.cancel();
        busy.current = false;
        setTick((t) => t + 1);
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, displayed]);
  const garment = garments[displayed];
  const cw = colourOf(garment);
  const total = garments.length;
  const size = sizes[garment.id] ?? (cw.sizes.length === 1 ? cw.sizes[0].label : null);
  const sizesRef = useRef<HTMLDivElement>(null);
  return (
    <aside className="hl-panel hl-rail-panel" aria-label={garment.name} data-leaving={leaving || undefined} data-entering={entering || undefined}>
      {eyebrow || heading ? (
        <div className="hl-intro">
          {eyebrow ? <p className="hl-eyebrow">{eyebrow}</p> : null}
          {heading ? <h2 className="hl-heading">{heading}</h2> : null}
        </div>
      ) : null}
      <div className="hl-piece-text">
        {total > 1 ? (
          <div className="hl-counter-row">
            <span className="hl-progress" aria-hidden="true" style={{ "--hl-p": (displayed + 1) / total } as CSSProperties} />
            <p className="hl-counter" aria-hidden="true">
              <span ref={numRef} className="hl-num hl-roll">{labels.counter(displayed + 1, total)}</span>
            </p>
            <div className="hl-arrows">
              <button type="button" className="hl-arrow" aria-label={labels.previous} aria-disabled={(!loop && index === 0) || undefined} onClick={() => (loop || index > 0) && onStep(-1)}>
                <Chevron dir={-1} />
              </button>
              <button type="button" className="hl-arrow" aria-label={labels.next} aria-disabled={(!loop && index === total - 1) || undefined} onClick={() => (loop || index < total - 1) && onStep(1)}>
                <Chevron dir={1} />
              </button>
            </div>
          </div>
        ) : null}
        <div ref={swapRef} className="hl-swap">
          <h3 className="hl-name">{garment.name}</h3>
          <Price amount={garment.price} compareAt={garment.compareAtPrice} currency={garment.currency} fmt={fmt} />
          <Swatches garment={garment} colour={colours[garment.id] ?? 0} setColour={(i) => setColourFor(garment.id, i)} labels={labels} />
          {garment.description ? <p className="hl-line hl-line-wide">{garment.description}</p> : null}
          <div ref={sizesRef}>
            <SizeTiles key={`${garment.id}-${colours[garment.id] ?? 0}`} sizes={cw.sizes} value={sizes[garment.id] ?? null} onChange={(v) => setSizeFor(garment.id, v)} labels={labels} />
          </div>
        </div>
        <div className="hl-actions">
          <AddToBagPill
            key={`${garment.id}-${colours[garment.id] ?? 0}`}
            size={size}
            inBag={inBag(garment, cw, size)}
            labels={labels}
            onAdd={() => onAdd(garment, cw, size as string)}
            onNeedSize={() => nudgeSizes(sizesRef.current, reduced)}
            price={fmt(garment.price, garment.currency)}
          />
          <a
            className="hl-see"
            href={garment.href}
            onClick={(e) => {
              if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onOpen();
            }}
          >
            {labels.seePiece}
            <Chevron dir={1} small />
          </a>
        </div>
        {garment.description ? <p className="hl-line hl-line-phone">{garment.description}</p> : null}
      </div>
      <p className="hl-demo-line">{labels.demoLine}</p>
    </aside>
  );
}

// ---------------------------------------------------------------- input

/** Drag and swipe with flick momentum, the horizontal wheel or trackpad, and the vertical wheel when the
 * host asks for it. Touch scrolls the page vertically: the axis is decided in the first 10 px (L-MSWM: the
 * flick is timed with the events' own timeStamp). */
function useRailInput(
  sceneRef: React.RefObject<HTMLDivElement | null>,
  engineRef: React.RefObject<RailMotion | null>,
  dragged: React.RefObject<boolean>,
  g: RoomGeometry | null,
  wheel: "page" | "rail",
  active: boolean,
) {
  useEffect(() => {
    const el = sceneRef.current;
    if (!el || !g || !active) return;
    const perStep = Math.max(90, 0.17 * g.W); // px of drag for one piece
    let id = -1;
    let x0 = 0;
    let y0 = 0;
    let pos0 = 0;
    let axis: "x" | "y" | null = null;
    let samples: { t: number; x: number }[] = [];
    const dirOf = () => (getComputedStyle(el).direction === "rtl" ? -1 : 1);
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || id !== -1) return;
      const m = engineRef.current;
      if (!m) return;
      id = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      pos0 = m.pos;
      axis = null;
      samples = [{ t: e.timeStamp, x: e.clientX }];
      dragged.current = false;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const m = engineRef.current;
      if (!m) return;
      const dx = e.clientX - x0;
      const dy = e.clientY - y0;
      if (!axis) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (axis === "y") {
          id = -1;
          return;
        }
        el.setPointerCapture(e.pointerId);
        m.setHover(null);
        dragged.current = true;
      }
      samples.push({ t: e.timeStamp, x: e.clientX });
      while (samples.length > 2 && e.timeStamp - samples[0].t > 90) samples.shift();
      const first = samples[0];
      const vpx = e.timeStamp > first.t ? ((e.clientX - first.x) / (e.timeStamp - first.t)) * 1000 : 0;
      const d = dirOf();
      m.drag(pos0 - (d * dx) / perStep, (-d * vpx) / perStep);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      const m = engineRef.current;
      if (!m || axis !== "x") return;
      const last = samples[samples.length - 1];
      const first = samples[0];
      const stale = e.timeStamp - last.t > 60; // the finger stopped before it lifted: no flick
      const vpx = !stale && last.t > first.t ? ((last.x - first.x) / (last.t - first.t)) * 1000 : 0;
      m.release((-dirOf() * vpx) / perStep);
      window.setTimeout(() => (dragged.current = false), 0); // the click after a drag chooses nothing
    };
    let wheelTimer = 0;
    let wheelPos: number | null = null;
    const onWheel = (e: WheelEvent) => {
      const m = engineRef.current;
      if (!m) return;
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!horizontal && wheel !== "rail") return; // the page scrolls: hijacking it is bad manners
      e.preventDefault();
      const d = horizontal ? e.deltaX : e.deltaY;
      const px = d * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1);
      if (!horizontal && Math.abs(px) >= 50) {
        m.go(Math.sign(px)); // a mouse wheel's notch: one piece per notch, chained into one move
        return;
      }
      if (wheelPos == null) wheelPos = m.pos;
      wheelPos += (dirOf() * px) / (perStep * 1.4);
      m.drag(wheelPos, 0);
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        wheelPos = null;
        m.release(0);
      }, 110);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(wheelTimer);
    };
  }, [sceneRef, engineRef, dragged, g, wheel, active]);
}

/** A bag with a few lines in it, for the review still of the bag. */
function demoBag(garments: Garment[], accessories: Accessory[]): BagLine[] {
  const out: BagLine[] = [];
  const t = (p: { src: string; width: number; height: number }) => ({ src: p.src, width: p.width, height: p.height });
  for (const [gm, size] of [[garments[0], "S"], [garments[2], "M"]] as const) {
    if (!gm) continue;
    const c = gm.colourways[0];
    out.push({ key: lineKey(gm.slug, c.name, size), kind: "garment", slug: gm.slug, name: gm.name, price: gm.price, currency: gm.currency, colour: c.name, size, quantity: 1, thumb: t(c.photo) });
  }
  const a = accessories[1];
  if (a) {
    const v = a.variants?.options[0]?.label;
    out.push({ key: lineKey(a.slug, undefined, v), kind: "accessory", slug: a.slug, name: a.name, price: a.price, currency: a.currency, size: v, quantity: 1, thumb: t(a.photo) });
  }
  return out;
}

export { AddToBagPill, BagDrawer, SizeGuide, SizeTiles } from "./buy";
export { fromShopifyProducts } from "./shopify";
