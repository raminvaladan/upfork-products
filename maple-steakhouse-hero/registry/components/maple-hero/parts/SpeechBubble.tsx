"use client";

// Maple's speech bubble: a cream card in Fraunces italic whose tail points at her mouth. It types each new line
// (about 22 ms a character), hides itself 6 s after the last change and comes back with the next one. Lines the
// guest caused are also put in a polite live region, whole, for screen readers.

import { useEffect, useRef } from "react";
import type { MapleBus } from "../bus";

export function SpeechBubble({ bus, msPerChar, hideMs, reduced }: { bus: MapleBus; msPerChar: number; hideMs: number; reduced: boolean }) {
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
      el.dataset.show = "";
      if (e.announce && live.current) live.current.textContent = e.text;
      if (reduced || msPerChar <= 0) {
        typed.current.textContent = e.text;
      } else {
        let n = 0;
        typed.current.textContent = "";
        typing = window.setInterval(() => {
          n++;
          typed.current!.textContent = e.text.slice(0, n);
          if (n >= e.text.length) clearInterval(typing);
        }, msPerChar);
      }
      hide = setTimeout(() => {
        delete el.dataset.show;
      }, hideMs + (reduced ? 0 : e.text.length * msPerChar));
    });
    return () => {
      off();
      clearInterval(typing);
      if (hide) clearTimeout(hide);
    };
  }, [bus, msPerChar, hideMs, reduced]);

  return (
    <>
      <div className="mh-bubble" ref={root} aria-hidden="true">
        <svg className="mh-bubble-tail" viewBox="0 0 64 54" aria-hidden="true">
          <path d="M0 0h30C34 14 44 34 62 52 42 46 22 30 12 0z" />
        </svg>
        <p className="mh-bubble-body">
          <span className="mh-bubble-sizer" ref={sizer} />
          <span className="mh-bubble-text" ref={typed} />
        </p>
      </div>
      <p className="mh-sr" aria-live="polite" ref={live} />
    </>
  );
}
