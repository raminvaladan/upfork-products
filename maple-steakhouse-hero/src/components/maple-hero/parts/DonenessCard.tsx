"use client";

// The doneness card: a cross-section lens, the readout (name, a temperature that counts, °F/°C), the probe rail
// with the chef's pick, and the kitchen ticket that prints below. On dark palettes it is warm leather-brown glass,
// on light ones bone paper; never a backdrop blur. While the guest works it, Maple keeps watching their plate.

import { useCallback, type CSSProperties } from "react";
import type { MapleBus } from "../bus";
import type { Cut, Doneness, HeroSettings, Units } from "../hero-settings";
import type { PhotoManifest } from "../photo-types";
import { useCount } from "./count";
import { KitchenTicket } from "./KitchenTicket";
import { PillRing } from "./PillRing";
import { ProbeRail } from "./ProbeRail";
import { SliceArt } from "./SliceArt";

export interface DonenessCardProps {
  settings: HeroSettings;
  cut: Cut;
  /** The index shown (follows a drag) and the committed one. */
  shown: number;
  committed: number;
  units: Units;
  photos: PhotoManifest["slices"];
  bus: MapleBus;
  reduced: boolean;
  stampKey: number;
  idPrefix: string;
  onUnits: (u: Units) => void;
  onPreview: (i: number) => void;
  onCommit: (i: number) => void;
}

export function DonenessCard(p: DonenessCardProps) {
  const { settings, cut, units } = p;
  const stops = settings.doneness;
  const d = stops[p.shown];
  const committed: Doneness = stops[p.committed];
  const chefIndex = stops.findIndex((s) => s.key === cut.chefsDoneness);
  const fmt = useCallback((v: number) => String(Math.round(v)), []);
  const tempRef = useCount<HTMLSpanElement>(units === "F" ? d.f : d.c, fmt, settings.timings.countMs, p.reduced);
  const titleId = `${p.idPrefix}-title`;

  return (
    <div
      className="mh-card"
      role="group"
      aria-labelledby={titleId}
      onPointerEnter={(e) => e.pointerType !== "touch" && p.bus.setCardActive(true)}
      onPointerLeave={(e) => e.pointerType !== "touch" && p.bus.setCardActive(false)}
      onFocus={() => p.bus.setCardActive(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) p.bus.setCardActive(false);
      }}
    >
      <div className="mh-card-main">
        <div className="mh-lens" aria-hidden="true">
          <div className="mh-lens-glass">
            {stops.map((s, i) => {
              const photo = p.photos[s.key];
              return (
                <span
                  key={s.key}
                  className="mh-lens-slice"
                  data-on={i === p.shown ? "" : undefined}
                  style={{ "--mh-fade": `${settings.timings.lensFadeMs}ms` } as CSSProperties}
                >
                  {photo ? (
                    <img src={photo.src} srcSet={`${photo.src} 240w, ${photo.src2x} 480w`} sizes="132px" alt="" width={240} height={240} loading="lazy" decoding="async" />
                  ) : (
                    <SliceArt doneness={s.key} />
                  )}
                </span>
              );
            })}
            <span className="mh-lens-sheen" />
          </div>
        </div>
        <div className="mh-readout">
          <p className="mh-card-title" id={titleId}>
            {settings.copy.donenessTitle}
          </p>
          <p className="mh-done-name">{d.label}</p>
          <div className="mh-temp-row">
            <p className="mh-temp" aria-hidden="true">
              <span className="mh-temp-num" ref={tempRef}>
                {units === "F" ? d.f : d.c}
              </span>
              <span className="mh-temp-unit">°{units}</span>
            </p>
            <div className="mh-units" role="radiogroup" aria-label="Temperature units">
              {(["F", "C"] as Units[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  role="radio"
                  aria-checked={units === u}
                  tabIndex={units === u ? 0 : -1}
                  onClick={() => p.onUnits(u)}
                  onKeyDown={(e) => {
                    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
                      e.preventDefault();
                      const next: Units = units === "F" ? "C" : "F";
                      p.onUnits(next);
                      (e.currentTarget.parentElement?.querySelector(`[data-u="${next}"]`) as HTMLElement | null)?.focus();
                    }
                  }}
                  data-u={u}
                >
                  °{u}
                  <PillRing />
                </button>
              ))}
              <span className="mh-units-thumb" data-u={units} aria-hidden="true" />
            </div>
          </div>
          <p className="mh-done-desc">{d.description}</p>
        </div>
        <ProbeRail
          stops={stops}
          value={p.shown}
          chefIndex={chefIndex}
          units={units}
          chefLabel={settings.copy.chefsPick}
          reduced={p.reduced}
          onPreview={p.onPreview}
          onCommit={p.onCommit}
        />
      </div>
      <div className="mh-card-print">
        <KitchenTicket
          cut={cut}
          doneness={committed}
          units={units}
          header={settings.copy.ticketHeader.toUpperCase()}
          stamp={settings.copy.ticketStamp}
          timeZone={settings.brand.timeZone}
          reduced={p.reduced}
          stampKey={p.stampKey}
        />
        <a className="mh-reserve" href={settings.reservationsUrl}>
          <span>{settings.copy.reserveCut}</span>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" />
          </svg>
        </a>
      </div>
    </div>
  );
}
