"use client";

// Buying: price, colour swatches, size tiles, the add-to-bag pill, the size guide and the bag's lines.
// Written for Hangline; Floodlit's pill had the same states, and was read, not imported.

import { useEffect, useId, useRef, useState } from "react";
import { markFailed } from "./room";
import { Check, CloseIcon } from "./icons";
import type { BagLine, Garment, HanglineLabels, Size, SizeChart } from "./types";

type Fmt = (amount: number, currency: string) => string;

export function Price({ amount, compareAt, currency, fmt }: { amount: number; compareAt?: number; currency: string; fmt: Fmt }) {
  return (
    <p className="hl-price">
      {compareAt && compareAt > amount ? (
        <>
          <s className="hl-price-was">{fmt(compareAt, currency)}</s>
          <span className="hl-price-now">{fmt(amount, currency)}</span>
        </>
      ) : (
        <span>{fmt(amount, currency)}</span>
      )}
    </p>
  );
}

export function Swatches({ garment, colour, setColour, labels }: { garment: Garment; colour: number; setColour: (i: number) => void; labels: HanglineLabels }) {
  if (garment.colourways.length < 1) return null;
  return (
    <div className="hl-swatches" role="radiogroup" aria-label={labels.colour}>
      {garment.colourways.map((c, i) => (
        <button
          key={c.name}
          type="button"
          role="radio"
          aria-checked={i === colour}
          tabIndex={i === colour ? 0 : -1}
          className="hl-swatch"
          onClick={() => setColour(i)}
          onKeyDown={(e) => radioKeys(e, i, garment.colourways.length, setColour)}
        >
          <span className="hl-swatch-dot" style={{ background: c.swatch }} />
          <span className="hl-swatch-name">{c.name}</span>
        </button>
      ))}
    </div>
  );
}

/** Arrow keys move the choice inside a radio group, as a radio group should. */
function radioKeys(e: React.KeyboardEvent, i: number, n: number, set: (i: number) => void) {
  const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
  if (!step) return;
  e.preventDefault();
  e.stopPropagation(); // the rail's own arrows must not move as well
  const next = (i + step + n) % n;
  set(next);
  const group = (e.currentTarget as HTMLElement).parentElement;
  (group?.children[next] as HTMLElement | undefined)?.focus();
}

export function SizeTiles({ sizes, value, onChange, labels }: { sizes: Size[]; value: string | null; onChange: (s: string) => void; labels: HanglineLabels }) {
  const only = sizes.length === 1 ? sizes[0].label : null;
  const current = value ?? only;
  const [note, setNote] = useState<string | null>(null);
  const noteId = useId();
  useEffect(() => setNote(null), [sizes]);
  const focusIndex = Math.max(0, sizes.findIndex((s) => s.label === current));
  return (
    <div className="hl-sizes-wrap">
      <div className="hl-sizes" role="radiogroup" aria-label={labels.size} aria-describedby={note ? noteId : undefined}>
        {sizes.map((s, i) => {
          const out = s.stock === 0;
          return (
            <button
              key={s.label}
              type="button"
              role="radio"
              aria-checked={current === s.label}
              aria-disabled={out || undefined}
              tabIndex={i === focusIndex ? 0 : -1}
              className="hl-size"
              data-out={out || undefined}
              onClick={() => {
                if (out) setNote(`${s.label}: ${labels.soldOut.toLowerCase()} in this colour.`);
                else {
                  setNote(null);
                  onChange(s.label);
                }
              }}
              onKeyDown={(e) =>
                radioKeys(e, i, sizes.length, (k) => {
                  if (sizes[k].stock > 0) onChange(sizes[k].label);
                })
              }
            >
              <span>{s.label}</span>
              {out ? <span className="hl-sr">, {labels.soldOut}</span> : null}
            </button>
          );
        })}
      </div>
      <p id={noteId} className="hl-size-note" aria-live="polite">
        {note ?? ""}
      </p>
    </div>
  );
}

export type PillState = "idle" | "adding" | "added" | "failed";

/** The pill: "Choose a size" until there is one, then "Add to bag", adding (only shown after 140 ms, so a
 * quick add does not flicker), a check, "In your bag", or the failure with the size kept. */
/** "Choose a size" is an invitation: a click brings the sizes forward with a small sideways nudge, and focuses
 * the first one a keyboard would reach (polish). Not with reduced motion. */
export function nudgeSizes(el: HTMLElement | null, reduced: boolean) {
  if (!el) return;
  el.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus();
  const still = reduced || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (!still && typeof el.animate === "function") {
    el.animate([{ transform: "none" }, { transform: "translateX(-5px)" }, { transform: "translateX(4px)" }, { transform: "translateX(-2px)" }, { transform: "none" }], { duration: 320, easing: "ease-out" });
  }
}

export function AddToBagPill({ size, inBag, labels, onAdd, onNeedSize, price }: {
  size: string | null; inBag: boolean; labels: HanglineLabels; onAdd: () => Promise<void>; onNeedSize?: () => void;
  /** the formatted price, shown after "Add to bag" once a size is chosen */
  price?: string;
}) {
  const [state, setState] = useState<PillState>("idle");
  const [showAdding, setShowAdding] = useState(false);
  const live = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    setState("idle");
  }, [size]);
  const ready = !!size;
  const click = async () => {
    if (!ready) {
      onNeedSize?.();
      return;
    }
    if (state === "adding") return;
    setState("adding");
    const t = window.setTimeout(() => setShowAdding(true), 140);
    try {
      await onAdd();
      setState("added");
    } catch {
      setState("failed");
    } finally {
      window.clearTimeout(t);
      setShowAdding(false);
    }
  };
  const label = !ready
    ? labels.chooseSize
    : state === "adding"
      ? showAdding
        ? labels.adding
        : labels.addToBag
      : state === "failed"
        ? labels.addFailed
        : state === "added" || inBag
          ? labels.inYourBag
          : labels.addToBag;
  const done = ready && (state === "added" || (inBag && state === "idle"));
  // "Add to bag · €149": the price on the button itself, only while that is what a click does
  const withPrice = !!price && ready && label === labels.addToBag && state !== "adding";
  return (
    <button
      type="button"
      className="hl-pill"
      data-ready={ready || undefined}
      data-state={state}
      data-done={done || undefined}
      aria-live="polite"
      onClick={click}
    >
      {done ? <Check /> : null}
      {state === "adding" && showAdding ? <span className="hl-pill-dots" aria-hidden="true"><i /><i /><i /></span> : null}
      <span ref={live} className="hl-pill-label">
        {label}
        {withPrice ? (
          <>
            <span className="hl-pill-sep" aria-hidden="true">·</span>
            <span className="hl-pill-price hl-num">{price}</span>
          </>
        ) : null}
      </span>
    </button>
  );
}

const CM_PER_IN = 2.54;

export function SizeGuide({ garment, chart, labels, unit, setUnit }: { garment: Garment; chart: SizeChart; labels: HanglineLabels; unit: "cm" | "in"; setUnit: (u: "cm" | "in") => void }) {
  const cols = (["chest", "waist", "length", "sleeve"] as const).filter((k) => chart.rows.some((r) => r[k] != null));
  const names: Record<string, string> = { chest: "Chest", waist: "Waist", length: "Length", sleeve: "Sleeve" };
  const conv = (v: number) => {
    if (chart.unit === unit) return v;
    const out = chart.unit === "cm" ? v / CM_PER_IN : v * CM_PER_IN;
    return unit === "in" ? Math.round(out * 2) / 2 : Math.round(out);
  };
  return (
    <>
      <div className="hl-sheet-head">
        <h3 className="hl-sheet-title">{labels.sizeGuide}</h3>
        <div className="hl-units" role="radiogroup" aria-label="Units">
          {(["cm", "in"] as const).map((u) => (
            <button key={u} type="button" role="radio" aria-checked={unit === u} onClick={() => setUnit(u)}>
              {u}
            </button>
          ))}
        </div>
      </div>
      <p className="hl-line">{garment.name}. Garment measurements, laid flat and doubled, in {unit === "cm" ? "centimetres" : "inches"}.</p>
      <table className="hl-table">
        <thead>
          <tr>
            <th scope="col">{labels.size}</th>
            {cols.map((k) => (
              <th key={k} scope="col">{names[k]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.rows.map((r) => (
            <tr key={r.size}>
              <th scope="row">{r.size}</th>
              {cols.map((k) => (
                <td key={k} className="hl-num">{r[k] != null ? conv(r[k] as number) : "–"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {chart.fitNote ? <p className="hl-fit">{chart.fitNote}</p> : null}
    </>
  );
}

export function BagDrawer({ lines, labels, fmt, onQty, onRemove, onCheckout }: {
  lines: BagLine[]; labels: HanglineLabels; fmt: Fmt; onQty: (key: string, q: number) => void; onRemove: (key: string) => void; onCheckout?: () => void;
}) {
  const subtotal = lines.reduce((n, l) => n + l.price * l.quantity, 0);
  const currency = lines[0]?.currency ?? "EUR";
  return (
    <>
      <div className="hl-sheet-head">
        <h3 className="hl-sheet-title">{labels.yourBag}</h3>
      </div>
      {lines.length === 0 ? (
        <p className="hl-line">{labels.bagEmpty}</p>
      ) : (
        <ul className="hl-lines">
          {lines.map((l) => (
            <li key={l.key} className="hl-bag-line">
              <span className="hl-bag-thumb">
                <img src={l.thumb.src} alt="" width={l.thumb.width} height={l.thumb.height} onError={markFailed} />
              </span>
              <span className="hl-bag-text">
                <span className="hl-bag-name">{l.name}</span>
                <span className="hl-bag-meta">{[l.colour, l.size].filter(Boolean).join(" · ")}</span>
                <span className="hl-qty" role="group" aria-label={`${labels.quantity}, ${l.name}`}>
                  <button type="button" aria-label="One less" onClick={() => (l.quantity > 1 ? onQty(l.key, l.quantity - 1) : onRemove(l.key))}>
                    −
                  </button>
                  <span className="hl-num" aria-live="polite">{l.quantity}</span>
                  <button type="button" aria-label="One more" onClick={() => onQty(l.key, l.quantity + 1)}>
                    +
                  </button>
                </span>
              </span>
              <span className="hl-bag-right">
                <span className="hl-num">{fmt(l.price * l.quantity, l.currency)}</span>
                <button type="button" className="hl-link" onClick={() => onRemove(l.key)} aria-label={`${labels.remove} ${l.name}`}>
                  {labels.remove}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="hl-bag-foot">
        <p className="hl-subtotal">
          <span>{labels.subtotal}</span>
          <span className="hl-num">{fmt(subtotal, currency)}</span>
        </p>
        <button type="button" className="hl-pill" data-ready={lines.length > 0 || undefined} aria-disabled={lines.length === 0 || undefined} onClick={() => lines.length && onCheckout?.()}>
          <span className="hl-pill-label">{labels.checkout}</span>
        </button>
        <p className="hl-demo-line">{labels.demoLine}</p>
      </div>
    </>
  );
}

export { CloseIcon };
