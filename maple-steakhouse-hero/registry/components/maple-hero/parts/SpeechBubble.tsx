"use client";

// Maple's lines, set like a quotation in a menu: a brass opening quote, the line in Fraunces italic, her name signed
// under it, and a hairline brass leader drawn from the quote to her cheek, ending in a small dot. It never covers
// her: the runtime places it beside her head on whichever side has room (or above it), and moves it with her. The
// line types (about 22 ms a character), hides 6 s after the last change and comes back with the next one. Lines the
// guest caused are also put in a polite live region, whole, for screen readers.

import { useEffect, useRef } from "react";
import type { MapleBus } from "../bus";

export function SpeechBubble({
  bus,
  name,
  msPerChar,
  hideMs,
  reduced,
}: {
  bus: MapleBus;
  name: string;
  msPerChar: number;
  hideMs: number;
  reduced: boolean;
}) {
  const root = useRef<HTMLDivElement | null>(null);
  const typed = useRef<HTMLSpanElement | null>(null);
  const sizer = useRef<HTMLSpanElement | null>(null);
  const live = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    let typing = 0;
    let hide: ReturnType<typeof setTimeout> | null = null;
    const off = bus.on((e) => {
      if (e.type !== "say") return;
      const el = root.current;
      if (!el || !typed.current || !sizer.current) return;
      clearInterval(typing);
      if (hide) clearTimeout(hide);
      sizer.current.textContent = e.text;
      // A new line: the runtime chooses its side again.
      delete el.dataset.side;
      el.dataset.show = "";
      el.dataset.line = String((Number(el.dataset.line) || 0) + 1);
      if (e.announce && live.current) live.current.textContent = e.text;
      if (reduced || msPerChar <= 0) {
        typed.current.textContent = e.text;
      } else {
        let n = 0;
        typed.current.textContent = "";
        // The leader draws first (about 0.35 s), then the line types.
        const start = window.setTimeout(() => {
          typing = window.setInterval(() => {
            n++;
            typed.current!.textContent = e.text.slice(0, n);
            if (n >= e.text.length) clearInterval(typing);
          }, msPerChar);
        }, 320);
        typing = start;
      }
      hide = setTimeout(() => {
        delete el.dataset.show;
      }, hideMs + (reduced ? 0 : e.text.length * msPerChar + 320));
    });
    return () => {
      off();
      clearInterval(typing);
      clearTimeout(typing);
      if (hide) clearTimeout(hide);
    };
  }, [bus, msPerChar, hideMs, reduced]);

  return (
    <>
      <div className="mh-say" ref={root} aria-hidden="true">
        <svg className="mh-say-lead" aria-hidden="true" focusable="false">
          <path pathLength={1} />
        </svg>
        <span className="mh-say-dot" />
        <figure className="mh-say-card">
          <span className="mh-say-mark">“</span>
          <p className="mh-say-body">
            <span className="mh-say-sizer" ref={sizer} />
            <span className="mh-say-text" ref={typed} />
          </p>
          <figcaption className="mh-say-by">{name}</figcaption>
        </figure>
      </div>
      <p className="mh-sr" aria-live="polite" ref={live} />
    </>
  );
}
