"use client";

// "The Board, tonight": six plates on a walnut counter with a brass rail, Maple standing at its right end.
// On first view the plates slide in from the counter's right end, as if a waiter sent them down it. On tablets and
// phones they stand in rows on the counter's top, every one in view.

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
  onSelect: (cut: Cut, el: HTMLElement) => void;
  boardRef: (el: HTMLElement | null) => void;
}

export function Board(p: BoardProps) {
  // The caption beside the board's title: the hint, or the tasting note of the cut pointed at. Filled here, not by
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
      // The note alone: the plate's name is under the plate, lifted.
      const note = document.createElement("span");
      note.className = "mh-caption-note";
      note.textContent = cut.note;
      el.append(note);
      if (!p.reduced) el.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: "ease-out" });
    }
  };

  const rowRef = useRef<HTMLDivElement | null>(null);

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
            onSelect={p.onSelect}
            onPeek={peek}
          />
        ))}
      </div>
    </div>
  );
}
