"use client";

import { useEffect, useRef, useState } from "react";
import { ThemeSwitch } from "./ThemeSwitch";

const LINKS = ["Markets", "Trade", "Earn", "Institutional", "Developers"];

/** The demo exchange's mark: three falling lanes that bend at a horizon, drawn in the palette's colours. */
export function HaldenMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <defs>
        <linearGradient id="halden-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--lf-c2, #60a5fa)" stopOpacity="0.2" />
          <stop offset="0.65" stopColor="var(--lf-c2, #60a5fa)" />
          <stop offset="1" stopColor="var(--lf-c3, #fff)" />
        </linearGradient>
      </defs>
      <rect x="0.75" y="0.75" width="26.5" height="26.5" rx="8" fill="none" stroke="currentColor" strokeOpacity="0.16" />
      <path
        d="M9 5v11.5c0 2.2-1.6 3.5-4 4.3M14 5v16.5M19 5v11.5c0 2.2 1.6 3.5 4 4.3"
        fill="none"
        stroke="url(#halden-g)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Demo only: the navigation of "Halden", the made-up exchange the demo hero belongs to. */
export function DemoNav() {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (setOpen(false), button.current?.focus());
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <nav aria-label="Main" className="relative mx-auto flex h-[72px] w-full max-w-[1600px] items-center gap-8 px-[var(--lf-gutter)] text-[var(--lf-fg)]">
      <a href="#" className="demo-focus flex items-center gap-2.5 rounded-lg text-[17px] font-semibold tracking-[-0.02em]">
        <HaldenMark />
        Halden
      </a>
      <ul className="m-0 hidden list-none gap-7 p-0 text-[14px] text-[var(--lf-fg-2)] min-[960px]:flex">
        {LINKS.map((l) => (
          <li key={l}>
            <a href="#" className="demo-focus rounded transition-colors hover:text-[var(--lf-fg)]">
              {l}
            </a>
          </li>
        ))}
      </ul>
      <div className="ml-auto flex items-center gap-3">
        <ThemeSwitch className="max-[520px]:hidden" />
        <a href="#" className="demo-focus hidden rounded-full px-3 py-2 text-[14px] text-[var(--lf-fg-2)] transition-colors hover:text-[var(--lf-fg)] min-[640px]:inline">
          Log in
        </a>
        <a
          href="#"
          className="demo-focus inline-flex h-9 items-center rounded-full bg-[var(--lf-fg)] px-4 text-[13.5px] font-medium text-[var(--lf-bg)] transition-opacity hover:opacity-90"
        >
          Get started
        </a>
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls="halden-menu"
          aria-label="Menu"
          onClick={() => setOpen((o) => !o)}
          className="demo-focus grid size-9 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--lf-line)] min-[960px]:hidden"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d={open ? "M4 4l8 8M12 4l-8 8" : "M2.5 5.5h11M2.5 10.5h11"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div
        ref={panel}
        id="halden-menu"
        hidden={!open}
        className="absolute inset-x-[var(--lf-gutter)] top-[68px] rounded-2xl border border-[var(--lf-line)] bg-[var(--lf-glass-strong)] p-2 shadow-[0_24px_60px_-24px_var(--lf-shadow)] backdrop-blur-xl min-[960px]:hidden"
      >
        <ul className="m-0 list-none p-0">
          {[...LINKS, "Log in"].map((l) => (
            <li key={l}>
              <a href="#" className="demo-focus block rounded-xl px-3 py-2.5 text-[15px] text-[var(--lf-fg-2)] hover:bg-[color-mix(in_srgb,var(--lf-fg)_7%,transparent)] hover:text-[var(--lf-fg)]">
                {l}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-[var(--lf-line)] px-3 pb-1 pt-3 min-[521px]:hidden">
          <span className="text-[13px] text-[var(--lf-fg-2)]">Theme</span>
          <ThemeSwitch />
        </div>
      </div>
    </nav>
  );
}
