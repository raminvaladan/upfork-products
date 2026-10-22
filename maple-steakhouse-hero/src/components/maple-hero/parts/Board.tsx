"use client";

// "The Board, tonight": six plates on a walnut counter with a brass rail, Maple standing at its right end.
// On first view the plates slide in from the counter's right end, as if a waiter sent them down it. On tablets and
// phones the row scrolls and snaps; the plate it settles on is the selected one and Maple's gaze target.

import { useEffect, useRef } from "react";
import type { MapleBus } from "../bus";
import type { Cut, CutId } from "../hero-settings";
import type { PhotoManifest } from "../photo-types";
import { Plate } from "./Plate";

export interface BoardProps {
  cuts: Cut[];
  selected: CutId;
  photos: PhotoManifest["plates"];
  menuUrl: string;
  bus: MapleBus;
  title: string;
  hint: string;
  labels: { yourCut: string; left: (n: number) => string };
  reduced: boolean;
  staggerMs: number;
  embers: { min: number; max: number; ms: number };
  pick: number;
  onSelect: (cut: Cut, el: HTMLElement, via: "pointer" | "scroll") => void;
  boardRef: (el: HTMLElement | null) => void;
}

export function Board(p: BoardProps) {
  // The caption under the board's title: the hint, or the tasting note of the cut pointed at. Filled here, not by
  // React, so pointing along the board renders nothing; a short fade carries each change.
  const caption = useRef<HTMLSpanElement | null>(null);
  const peeked = useRef<string | null>(null);
  const peek = (cut: Cut | null) => {
    const el = caption.current;
    if (!el || (cut?.id ?? null) === peeked.current) return;
    peeked.current = cut?.id ?? null;
    el.parentElement!.toggleAttribute("data-peek", Boolean(cut));
    el.replaceChildren();
    if (cut) {
      const name = document.createElement("span");
      name.className = "mh-caption-name";
      name.textContent = cut.name;
      const note = document.createElement("span");
      note.className = "mh-caption-note";
      note.textContent = cut.note;
      el.append(name, note);
      if (!p.reduced) el.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: "ease-out" });
    }
  };

  const rowRef = useRef<HTMLDivElement | null>(null);
  const plates = useRef(new Map<CutId, HTMLElement>());

  // The entrance: once, when the board first comes into view.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const els = [...row.querySelectorAll<HTMLElement>(".mh-plate[data-enter]")];
    const reveal = () => els.forEach((el) => el.removeAttribute("data-enter"));
    if (p.reduced || typeof IntersectionObserver === "undefined") {
      reveal();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const end = row.getBoundingClientRect().right;
        els.forEach((el, i) => {
          const r = el.getBoundingClientRect();
          const dx = Math.max(60, end - r.left);
          el.removeAttribute("data-enter");
          el.animate(
            [
              { transform: `translateX(${dx}px)`, opacity: 0 },
              { transform: `translateX(${dx * 0.12}px)`, opacity: 1, offset: 0.55 },
              { transform: "translateX(-3px)", offset: 0.82 },
              { transform: "none", opacity: 1 },
            ],
            { duration: 900 + (els.length - i) * 40, delay: 120 + i * p.staggerMs, easing: "cubic-bezier(.25,.8,.3,1)", fill: "backwards" },
          );
        });
      },
      { threshold: 0.2 },
    );
    io.observe(row);
    return () => io.disconnect();
    // Runs once per mount: the entrance is a first-view moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When the row scrolls (phones, tablets), it opens on the selected plate.
  useEffect(() => {
    const row = rowRef.current;
    const el = plates.current.get(p.selected);
    if (!row || !el || row.scrollWidth <= row.clientWidth + 4) return;
    row.scrollLeft = el.offsetLeft + el.offsetWidth / 2 - row.clientWidth / 2;
    // Only on mount: later selections come from the guest, who already has the plate in view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Phones and tablets: the plate the row settles on is selected and watched.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    // Only the guest's own scrolling selects: not snapping on load, not the centring below.
    let guest = false;
    const mark = () => {
      guest = true;
    };
    const settle = () => {
      if (!guest) return;
      if (row.scrollWidth <= row.clientWidth + 4) return;
      const mid = row.getBoundingClientRect().left + row.clientWidth / 2;
      let best: HTMLElement | null = null;
      let bestD = Infinity;
      for (const el of plates.current.values()) {
        const r = el.getBoundingClientRect();
        const d = Math.abs(r.left + r.width / 2 - mid);
        if (d < bestD) {
          bestD = d;
          best = el;
        }
      }
      if (!best) return;
      const id = best.dataset.cut as CutId;
      const cut = p.cuts.find((c) => c.id === id);
      p.bus.touched(best, performance.now());
      if (cut && id !== p.selected) p.onSelect(cut, best, "scroll");
    };
    const onScroll = () => {
      if (!guest) return;
      p.bus.touched(null, performance.now());
      if (timer) clearTimeout(timer);
      timer = setTimeout(settle, 140);
    };
    row.addEventListener("scroll", onScroll, { passive: true });
    for (const t of ["pointerdown", "touchstart", "wheel", "keydown"]) row.addEventListener(t, mark, { passive: true });
    return () => {
      row.removeEventListener("scroll", onScroll);
      for (const t of ["pointerdown", "touchstart", "wheel", "keydown"]) row.removeEventListener(t, mark);
      if (timer) clearTimeout(timer);
    };
  }, [p]);

  return (
    <div className="mh-board">
      <div className="mh-board-head">
        <h2 className="mh-board-title" id="mh-board-title">
          {p.title}
        </h2>
        <p className="mh-board-hint">
          <span className="mh-caption-hint">{p.hint}</span>
          <span className="mh-caption-cut" ref={caption} aria-hidden="true" />
        </p>
      </div>
      <div className="mh-counter" aria-hidden="true">
        <span className="mh-deck">
          <span className="mh-deck-grain" />
        </span>
        <span className="mh-counter-top" />
        <span className="mh-rail">
          <span className="mh-rail-glint" />
        </span>
        <span className="mh-posts" />
      </div>
      <div
        className="mh-plates"
        ref={(el) => {
          rowRef.current = el;
          p.boardRef(el);
        }}
        role="group"
        aria-labelledby="mh-board-title"
      >
        {p.cuts.map((cut, i) => (
          <Plate
            key={cut.id}
            cut={cut}
            index={i}
            selected={cut.id === p.selected}
            photo={p.photos[cut.id]}
            href={`${p.menuUrl}`}
            bus={p.bus}
            labels={p.labels}
            reduced={p.reduced}
            embers={p.embers}
            pick={p.pick}
            onSelect={(c, el) => p.onSelect(c, el, "pointer")}
            onPeek={peek}
            plateRef={(el) => {
              if (el) plates.current.set(cut.id, el);
              else plates.current.delete(cut.id);
            }}
          />
        ))}
      </div>
    </div>
  );
}
