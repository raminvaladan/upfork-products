"use client";

// The tray: accessories laid out on an oak table beside the rail, seen from above. A piece lifts under the
// pointer with its shadow; a chosen piece stays lifted and outlined while its panel is open (V18), and the
// others dim by light, never by opacity (LESSONS 23).

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AddToBagPill, Price, SizeTiles } from "./buy";
import { markFailed, settle } from "./room";
import { CloseIcon, Heart } from "./icons";
import type { Accessory, GalleryImage, HanglineLabels } from "./types";

type Fmt = (amount: number, currency: string) => string;

export function Tray({ accessories, chosen, onChoose, labels, fmt, tray, trayRef, onReady }: {
  accessories: Accessory[]; chosen: number | null; onChoose: (i: number) => void; labels: HanglineLabels; fmt: Fmt;
  tray?: { src: string }; trayRef?: React.Ref<HTMLDivElement>; onReady?: () => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  // every picture of the tray, and its surface, decoded before the tray is shown whole (onReady); a piece
  // whose picture is late stays out of sight until it is decoded, never drawn half way down
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const root = list.current;
    if (!root) return;
    let live = true;
    const imgs = [...root.querySelectorAll<HTMLImageElement>("img")];
    // a piece whose picture fails stays out of sight (settle); the tray still arrives
    const each = imgs.map((im) =>
      settle(im).then((ok) => {
        if (ok && live && im.classList.contains("hl-tray-img")) im.closest("li")?.setAttribute("data-ready", "");
      }),
    );
    if (tray) {
      const s = new Image();
      s.src = tray.src;
      each.push(settle(s).then(() => undefined));
    }
    Promise.all(each).then(() => live && onReady?.());
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const tagFor = hover ?? null;
  const a = tagFor != null ? accessories[tagFor] : null;
  return (
    <div className="hl-tray-wrap">
      <div ref={trayRef} className="hl-tray" style={tray ? ({ "--hl-tray-src": `url(${tray.src})` } as CSSProperties) : undefined}>
        <div className="hl-tray-light" aria-hidden="true" />
        <ul ref={list} className="hl-tray-list" aria-label={labels.accessories}>
          {accessories.map((x, i) => (
            <li
              key={x.id}
              className="hl-tray-piece"
              data-chosen={i === chosen || undefined}
              data-hover={i === hover || undefined}
              data-dim={chosen != null && i !== chosen ? true : undefined}
              style={{ left: `${x.place.x * 100}%`, top: `${x.place.y * 100}%`, "--px": `${x.place.x * 100}%`, "--py": `${x.place.y * 100}%`, "--rot": `${x.place.rotation}deg` } as CSSProperties}
            >
              <a
                href={x.href}
                className="hl-tray-link"
                aria-label={`${x.name}, ${fmt(x.price, x.currency)}`}
                aria-current={i === chosen ? "true" : undefined}
                onPointerEnter={(e) => e.pointerType !== "touch" && setHover(i)}
                onPointerLeave={() => setHover((h) => (h === i ? null : h))}
                onFocus={() => setHover(i)}
                onBlur={() => setHover((h) => (h === i ? null : h))}
                onClick={(e) => {
                  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onChoose(i);
                }}
              >
                <img className="hl-tray-shadow" src={x.photo.shadow} alt="" aria-hidden="true" draggable={false} />
                <img className="hl-tray-img" src={x.photo.src} srcSet={x.photo.srcSet} sizes="(min-width: 1100px) 16vw, 34vw" width={x.photo.width} height={x.photo.height} alt={x.photo.alt} draggable={false} />
              </a>
            </li>
          ))}
        </ul>
        {a && tagFor !== chosen ? (
          <div className="hl-tray-tag" style={{ left: `${a.place.x * 100}%`, top: `${Math.min(92, a.place.y * 100 + 17)}%` } as CSSProperties} aria-hidden="true">
            <span className="hl-tag-name">{a.name}</span>
            <span className="hl-tag-price">{fmt(a.price, a.currency)}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function AccessoryPanel({ a, index, total, labels, fmt, variant, setVariant, inBag, onAdd, saved, onSave, onClose, phase, handle, panelRef, onKeyDown, phone }: {
  a: Accessory; index: number; total: number; labels: HanglineLabels; fmt: Fmt; variant: string | null; setVariant: (v: string) => void;
  inBag: boolean; onAdd: () => Promise<void>; saved: boolean; onSave: () => void; onClose: () => void; phase: string; handle?: ReactNode;
  panelRef?: React.Ref<HTMLElement>; onKeyDown?: (e: React.KeyboardEvent) => void; phone: boolean;
}) {
  const [active, setActive] = useState(0);
  useEffect(() => setActive(0), [a.id]);
  const big = a.gallery[active] ?? a.gallery[0];
  return (
    <div ref={panelRef as React.Ref<HTMLDivElement>} className="hl-panel hl-acc-panel" role="dialog" aria-modal={phone ? "true" : "false"} aria-label={a.name} data-phase={phase} onKeyDown={onKeyDown}>
      {handle}
      <div className="hl-acc-top hl-rise" style={{ "--d": 0 } as CSSProperties}>
        <p className="hl-counter">
          <span className="hl-num">{labels.counter(index + 1, total)}</span>
        </p>
        <button type="button" className="hl-back" onClick={onClose}>
          {labels.close}
          <CloseIcon />
        </button>
      </div>
      <div className="hl-rise" style={{ "--d": 1 } as CSSProperties}>
        <h3 className="hl-name">{a.name}</h3>
        <Price amount={a.price} compareAt={a.compareAtPrice} currency={a.currency} fmt={fmt} />
        {a.description ? <p className="hl-line">{a.description}</p> : null}
      </div>
      <div className="hl-acc-gallery hl-rise" style={{ "--d": 2 } as CSSProperties}>
        <span className="hl-acc-main" data-kind={big?.kind}>
          {big ? <AccImage key={big.src} img={big} /> : null}
        </span>
        {a.gallery.length > 1 ? (
          <span className="hl-acc-thumbs" role="tablist" aria-label="Views">
            {a.gallery.map((gi, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === active} className="hl-acc-thumb" onClick={() => setActive(i)} aria-label={gi.alt}>
                <img src={gi.src} srcSet={gi.srcSet} sizes="96px" width={gi.width} height={gi.height} alt="" onError={markFailed} />
              </button>
            ))}
          </span>
        ) : null}
      </div>
      <div className="hl-rise" style={{ "--d": 3 } as CSSProperties}>
        {a.variants ? (
          <>
            <p className="hl-label">{a.variants.label}</p>
            <SizeTiles key={a.id} sizes={a.variants.options} value={variant} onChange={setVariant} labels={{ ...labels, size: a.variants.label }} />
          </>
        ) : null}
        <div className="hl-actions">
          <AddToBagPill key={a.id} size={a.variants ? variant : "one"} inBag={inBag} labels={a.variants ? { ...labels, chooseSize: `Choose a ${a.variants.label.toLowerCase()}` } : labels} onAdd={onAdd} price={fmt(a.price, a.currency)} />
          <button type="button" className="hl-save" aria-pressed={saved} aria-label={saved ? labels.saved : labels.save} onClick={onSave}>
            <Heart filled={saved} />
          </button>
        </div>
      </div>
      <p className="hl-demo-line">{labels.demoLine}</p>
    </div>
  );
}

/** One image of an accessory: shown only once decoded, over the plate tone, never as a ghost. */
function AccImage({ img }: { img: GalleryImage }) {
  const ref = useRef<HTMLImageElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let live = true;
    // a failed picture stays hidden over the plate tone, never a broken icon
    settle(el).then((ok) => live && ok && setReady(true));
    return () => {
      live = false;
    };
  }, []);
  return <img ref={ref} src={img.src} srcSet={img.srcSet} sizes="(min-width: 1100px) 22vw, 60vw" width={img.width} height={img.height} alt={img.alt} data-ready={ready || undefined} />;
}

export function TrayIntro({ labels, heading, line }: { labels: HanglineLabels; heading: ReactNode; line: ReactNode }) {
  return (
    <aside className="hl-panel hl-tray-intro">
      <div className="hl-intro">
        <p className="hl-eyebrow">{labels.accessories}</p>
        <h2 className="hl-heading">{heading}</h2>
      </div>
      <p className="hl-line">{line}</p>
      <p className="hl-demo-line">{labels.demoLine}</p>
    </aside>
  );
}
