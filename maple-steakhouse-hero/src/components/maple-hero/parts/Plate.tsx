"use client";

// One cut on the board: the photo (or its drawn stand-in) on a soft shadow, the name, weight and price, an aging
// badge and how many are left. Hover or keyboard focus lifts and turns the plate and turns Maple's head to it; a
// tasting note slides up. It is a link to the menu underneath, so the board still works without JavaScript.

import { motion, type Variants } from "motion/react";
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";
import type { MapleBus } from "../bus";
import type { Cut } from "../hero-settings";
import type { PlatePhoto } from "../photo-types";
import { Embers } from "./Embers";
import { PlateArt } from "./PlateArt";

const spring = { type: "spring", stiffness: 420, damping: 22, mass: 0.8 } as const;

const dish: Variants = {
  rest: { y: 0, rotate: 0, transition: spring },
  lift: { y: -8, rotate: 10, transition: spring },
};
const shadow: Variants = {
  rest: { opacity: 0.55, scale: 1, transition: spring },
  lift: { opacity: 0.9, scale: 1.08, transition: spring },
};
const note: Variants = {
  rest: { opacity: 0, y: 6, transition: { type: "spring", stiffness: 380, damping: 30 } },
  lift: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 380, damping: 30 } },
};

export interface PlateProps {
  cut: Cut;
  index: number;
  selected: boolean;
  photo?: PlatePhoto;
  href: string;
  bus: MapleBus;
  labels: { yourCut: string; left: (n: number) => string };
  reduced: boolean;
  embers: { min: number; max: number; ms: number };
  /** Counts the guest's picks: a new value makes embers rise from the selected plate. */
  pick: number;
  onSelect: (cut: Cut, el: HTMLElement) => void;
  plateRef?: (el: HTMLElement | null) => void;
}

export function Plate({ cut, index, selected, photo, href, bus, labels, reduced, embers, pick, onSelect, plateRef }: PlateProps) {
  const onPointerEnter = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "touch") bus.setHovered(e.currentTarget);
  };
  const onPointerLeave = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "touch") bus.setHovered(null);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === " ") {
      e.preventDefault();
      onSelect(cut, e.currentTarget);
    }
  };
  return (
    <motion.a
      ref={plateRef}
      href={href}
      role="button"
      aria-pressed={selected}
      className="mh-plate"
      data-gaze-target=""
      data-cut={cut.id}
      data-selected={selected ? "" : undefined}
      data-enter=""
      style={{ "--mh-i": index } as CSSProperties}
      initial={false}
      animate="rest"
      whileHover={reduced ? undefined : "lift"}
      whileFocus={reduced ? undefined : "lift"}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={(e) => {
        if (e.currentTarget.matches(":focus-visible")) bus.setFocused(e.currentTarget);
      }}
      onBlur={() => bus.setFocused(null)}
      onKeyDown={onKeyDown}
      onClick={(e) => {
        e.preventDefault();
        onSelect(cut, e.currentTarget);
      }}
    >
      <span className="mh-plate-dish" data-gaze-point="">
        <motion.span className="mh-plate-shadow" variants={shadow} aria-hidden="true" />
        <span className="mh-plate-ring" aria-hidden="true" />
        <motion.span className="mh-plate-photo" variants={dish}>
          {photo ? (
            <img
              src={photo.src}
              srcSet={`${photo.src} 192w, ${photo.src2x} 384w`}
              sizes="(max-width: 767px) 132px, 132px"
              alt=""
              width={192}
              height={Math.round(192 / photo.aspect)}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          ) : (
            <PlateArt shape={cut.shape} className="mh-plate-art" />
          )}
        </motion.span>
        {selected && !reduced && <Embers pick={pick} {...embers} />}
      </span>
      <span className="mh-plate-text">
        <span className="mh-plate-badge">{cut.badge}</span>
        <span className="mh-plate-name">{cut.name}</span>
        <span className="mh-plate-meta">
          <span>{cut.weight}</span>
          <span className="mh-plate-price">${cut.price}</span>
        </span>
        <span className="mh-plate-left">
          <span className="mh-plate-yours">{labels.yourCut}</span>
          <span className="mh-plate-count">{labels.left(cut.leftTonight)}</span>
        </span>
      </span>
      <motion.span className="mh-plate-note" variants={note}>
        {cut.note}
      </motion.span>
    </motion.a>
  );
}
