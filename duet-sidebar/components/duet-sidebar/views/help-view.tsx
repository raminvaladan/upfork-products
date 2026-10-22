"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { useDuet } from "../context";
import { ChatDots, Info } from "../glyphs";
import { Check, ChevronRight } from "../marks";
import { DuetKbd, DuetSection, DuetView } from "./settings-primitives";

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** Help & info: the keyboard shortcuts, About, and a small feedback form. */
export default function HelpView() {
  const ctx = useDuet();
  const { labels, help } = ctx;
  const mod = isMac() ? "⌘" : "Ctrl";
  const [open, setOpen] = React.useState<"about" | "feedback" | null>(null);

  const rows: [React.ReactNode, string][] = [
    [
      <>
        <DuetKbd>{mod}</DuetKbd>
        <DuetKbd>B</DuetKbd>
      </>,
      labels.shortcutToggle,
    ],
  ];
  if (ctx.search)
    rows.push([
      <>
        <DuetKbd>/</DuetKbd>
        <DuetKbd>{mod}</DuetKbd>
        <DuetKbd>K</DuetKbd>
      </>,
      labels.shortcutSearch,
    ]);
  rows.push([<DuetKbd key="esc">Esc</DuetKbd>, labels.shortcutBack]);
  rows.push([
    <>
      <DuetKbd>↑</DuetKbd>
      <DuetKbd>↓</DuetKbd>
      <DuetKbd>←</DuetKbd>
      <DuetKbd>→</DuetKbd>
    </>,
    labels.shortcutMove,
  ]);

  return (
    <DuetView>
      <DuetSection label={labels.shortcuts}>
        <div>
          {rows.map(([keys, text], i) => (
            <div className="duet-shortcut" key={i}>
              <span>{text}</span>
              <span className="duet-shortcut-keys">{keys}</span>
            </div>
          ))}
        </div>
      </DuetSection>
      <div>
        <Disclosure icon={<Info />} label={labels.about(ctx.brand.name)} open={open === "about"} onToggle={() => setOpen((o) => (o === "about" ? null : "about"))}>
          <p className="duet-setting-hint" style={{ margin: "0 4px 12px", lineHeight: 1.5 }}>
            {help?.about ?? `${ctx.brand.name} · 1.0`}
          </p>
        </Disclosure>
        <Disclosure icon={<ChatDots />} label={labels.feedback} open={open === "feedback"} onToggle={() => setOpen((o) => (o === "feedback" ? null : "feedback"))}>
          <Feedback />
        </Disclosure>
      </div>
    </DuetView>
  );
}

function Disclosure({
  icon,
  label,
  open,
  onToggle,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const { reduced } = useDuet();
  const id = React.useId();
  return (
    <>
      <button type="button" className="duet-link-row" aria-expanded={open} aria-controls={id} onClick={onToggle}>
        <span className="duet-setting-glyph" aria-hidden="true">
          {icon}
        </span>
        <span className="duet-option-label">{label}</span>
        <span className="duet-option-end" aria-hidden="true" style={{ transform: open ? "rotate(90deg)" : undefined, transition: "transform 300ms var(--duet-spring-tile)" }}>
          <ChevronRight className="duet-flip" />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={id}
            style={{ overflow: "hidden" }}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 40 }}
          >
            {children}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function Feedback() {
  const ctx = useDuet();
  const [text, setText] = React.useState("");
  const [phase, setPhase] = React.useState<"write" | "busy" | "sent">("write");
  const id = React.useId();
  if (phase === "sent")
    return (
      <p className="duet-setting-hint" role="status" style={{ display: "flex", alignItems: "center", gap: 8, margin: "0 4px 12px" }}>
        <Check className="duet-inline-check" /> {ctx.labels.feedbackThanks}
      </p>
    );
  return (
    <form
      style={{ display: "flex", flexDirection: "column", gap: 10, padding: "2px 4px 12px" }}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim() || phase !== "write") return;
        setPhase("busy");
        try {
          await ctx.help?.onFeedback?.(text.trim());
          setPhase("sent");
        } catch {
          setPhase("write");
        }
      }}
    >
      <label htmlFor={id} className="duet-sr">
        {ctx.labels.feedback}
      </label>
      <textarea
        id={id}
        className="duet-textarea"
        rows={3}
        value={text}
        placeholder={ctx.labels.feedbackPlaceholder}
        onChange={(e) => setText(e.target.value)}
      />
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button type="submit" className="duet-btn duet-btn-solid" disabled={!text.trim()} aria-busy={phase === "busy" || undefined}>
          {phase === "busy" ? <span className="duet-spinner" aria-hidden="true" /> : null}
          {ctx.labels.feedbackSend}
        </button>
      </div>
    </form>
  );
}
