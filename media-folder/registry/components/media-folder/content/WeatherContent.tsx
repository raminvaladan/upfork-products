"use client";

import { animate } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { useDesktop, useWin } from "../context";
import type { MediaItemWeatherCondition, WeatherItem } from "../types";

const LABEL: Record<MediaItemWeatherCondition, string> = { sun: "Sunny", cloud: "Cloudy", rain: "Rain", snow: "Snow", storm: "Thunderstorms" };

const RAYS = (
  <svg viewBox="0 0 40 40" aria-hidden>
    {Array.from({ length: 8 }, (_, i) => (
      <rect key={i} x="19" y="2.5" width="2" height="6" rx="1" transform={`rotate(${i * 45} 20 20)`} />
    ))}
  </svg>
);

/**
 * The five conditions as small drawings. The moving parts (turning rays, falling rain and snow, a flickering bolt)
 * are HTML layers over a still SVG, so the compositor animates them without repainting; small icons stay still.
 */
export function WeatherIcon({ condition, size = 40 }: { condition: MediaItemWeatherCondition; size?: number }) {
  const live = size >= 24;
  return (
    <span className={`md-wx md-wx--${condition}`} data-live={live || undefined} style={{ width: size, height: size }} aria-hidden>
      {condition === "sun" && <span className="md-wx-rays">{RAYS}</span>}
      <svg viewBox="0 0 40 40" width={size} height={size}>
        {condition === "sun" ? (
          <circle className="md-wx-sun" cx="20" cy="20" r="8" />
        ) : (
          <path className="md-wx-cloud" d="M13 31h17a7 7 0 0 0 .8-13.96A10 10 0 0 0 11.6 20.2 5.5 5.5 0 0 0 13 31Z" />
        )}
        {condition === "storm" && !live && <path className="md-wx-bolt" d="m21 29-4 6h4l-2 5 6-7h-4l2-4z" />}
      </svg>
      {condition === "rain" && [35, 52.5, 70].map((x, i) => <i key={x} className="md-wx-drop" style={{ left: `${x}%`, animationDelay: `${i * 0.33}s` }} />)}
      {condition === "snow" && [35, 52.5, 70].map((x, i) => <i key={x} className="md-wx-flake" style={{ left: `${x}%`, animationDelay: `${i * 0.5}s` }} />)}
      {condition === "storm" && live && (
        <span className="md-wx-flash">
          <svg viewBox="0 0 40 40">
            <path className="md-wx-bolt" d="m21 29-4 6h4l-2 5 6-7h-4l2-4z" />
          </svg>
        </span>
      )}
    </span>
  );
}

/** Soft green hills under a pale sky, drawn in SVG (sharp at any size, recolourable, no request). */
function Hills() {
  const id = useId().replace(/[^\w-]/g, "");
  const u = (n: string) => `url(#${id}${n})`;
  return (
    <svg className="md-hills" viewBox="0 0 300 170" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c6e6ff" />
          <stop offset="0.75" stopColor="#eef8f4" />
        </linearGradient>
        <linearGradient id={`${id}hill-a`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfe3b4" />
          <stop offset="1" stopColor="#8fcf8a" />
        </linearGradient>
        <linearGradient id={`${id}hill-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9ad596" />
          <stop offset="1" stopColor="#5fb46d" />
        </linearGradient>
        <linearGradient id={`${id}hill-c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#74c27a" />
          <stop offset="1" stopColor="#3f9a57" />
        </linearGradient>
      </defs>
      <rect width="300" height="170" fill={u("sky")} />
      <path d="M0 108C48 88 92 84 140 96s104 14 160-6v80H0z" fill={u("hill-a")} />
      <path d="M0 128c56-22 112-26 168-10 46 13 92 10 132-6v58H0z" fill={u("hill-b")} />
      <path d="M0 150c70-18 140-16 206-4 34 6 66 4 94-4v28H0z" fill={u("hill-c")} />
    </svg>
  );
}

/** A glassy weather card from props alone (no request): counts the temperature up when it opens, marks today. */
export function WeatherContent({ item }: { item: WeatherItem }) {
  const w = useWin();
  const { reduced } = useDesktop();
  const temp = useRef<HTMLSpanElement>(null);
  const today = item.today ?? 0;

  useEffect(() => {
    const el = temp.current;
    if (!el) return;
    if (!w.shown || reduced) {
      el.textContent = String(item.tempC);
      return;
    }
    const c = animate(0, item.tempC, {
      duration: 1.1,
      delay: 0.25,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: (v) => (el.textContent = String(Math.round(v))),
    });
    return () => c.stop();
  }, [w.shown, reduced, item.tempC]);

  return (
    <div className="md-weather" style={item.bg ? { background: item.bg } : undefined}>
      {!item.bg && <Hills />}
      <div className="md-wx-top">
        <div>
          <p className="md-wx-place">{item.location}</p>
          {item.date && <p className="md-wx-date">{item.date}</p>}
        </div>
        <WeatherIcon condition={item.condition} />
      </div>
      <p className="md-wx-now">
        <span className="md-wx-temp">
          <span ref={temp}>{item.tempC}</span>°
        </span>
        <span className="md-wx-cond">
          {LABEL[item.condition]}
          {item.feelsLikeC !== undefined && <span>Feels like {item.feelsLikeC}°</span>}
        </span>
      </p>
      {item.days && item.days.length > 0 && (
        <ol className="md-wx-days" aria-label="This week">
          {item.days.map((day, i) => (
            <li key={day.label + i} data-today={i === today || undefined} aria-current={i === today ? "date" : undefined}>
              <span>{day.label}</span>
              <WeatherIcon condition={day.condition} size={14} />
              <b>{day.hiC}°</b>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
