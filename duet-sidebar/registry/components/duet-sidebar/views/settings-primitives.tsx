"use client";

import { motion } from "motion/react";
import * as React from "react";
import { DuetContext } from "../context";
import { Check, ChevronRight } from "../marks";
import { Popover } from "../popovers/popover";
import { TILE } from "../springs";
import type { DuetIcon } from "../types";

/**
 * Building blocks for the Settings view (or any view you push), themed with the sidebar. Compose them and pass the
 * result as `settings`:
 *
 *   <DuetView>
 *     <DuetSection label="Appearance"><DuetSegmented … /></DuetSection>
 *     <DuetSetting icon={Captions} label="Captions"><DuetSwitch … /></DuetSetting>
 *   </DuetView>
 */
export function DuetView({ children }: { children: React.ReactNode }) {
  return <div className="duet-view">{children}</div>;
}

export function DuetSection({ label, children }: { label: string; children: React.ReactNode }) {
  const id = React.useId();
  return (
    <section className="duet-section" aria-labelledby={id}>
      <div className="duet-section-label" id={id}>
        {label}
      </div>
      {children}
    </section>
  );
}

/** A setting row: glyph, label (and hint), and its control on the end. */
export function DuetSetting({ icon: Icon, label, hint, children }: { icon?: DuetIcon; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="duet-setting">
      {Icon ? (
        <span className="duet-setting-glyph" aria-hidden="true">
          <Icon />
        </span>
      ) : null}
      <span className="duet-setting-text">
        <span className="duet-setting-label">{label}</span>
        {hint ? <span className="duet-setting-hint">{hint}</span> : null}
      </span>
      {children}
    </div>
  );
}

export function DuetKbd({ children }: { children: React.ReactNode }) {
  return <kbd className="duet-kbd">{children}</kbd>;
}

/** An on/off switch: the thumb springs across and the track fills. */
export function DuetSwitch({
  checked,
  onCheckedChange,
  label,
  disabled,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      className="duet-switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
    >
      <span className="duet-switch-thumb" aria-hidden="true" />
    </button>
  );
}

type Option<T extends string> = { value: T; label: string; icon?: DuetIcon };

/** Arrow keys move the choice inside a radio group (one tab stop). */
function useRadioKeys<T extends string>(options: { value: T }[], value: T, onChange: (v: T) => void) {
  const dir = React.useContext(DuetContext)?.dir ?? "ltr";
  return (e: React.KeyboardEvent<HTMLElement>) => {
    const i = options.findIndex((o) => o.value === value);
    const next = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    const prev = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    let j = -1;
    if (e.key === next || e.key === "ArrowDown") j = (i + 1) % options.length;
    else if (e.key === prev || e.key === "ArrowUp") j = (i - 1 + options.length) % options.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = options.length - 1;
    if (j < 0) return;
    e.preventDefault();
    onChange(options[j].value);
    const buttons = e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]');
    buttons[j]?.focus();
  };
}

/** A segmented control whose selection pill slides between the options. */
export function DuetSegmented<T extends string>({
  value,
  onValueChange,
  options,
  label,
}: {
  value: T;
  onValueChange: (v: T) => void;
  options: Option<T>[];
  label: string;
}) {
  const id = React.useId();
  const reduced = React.useContext(DuetContext)?.reduced ?? false;
  const onKeyDown = useRadioKeys(options, value, onValueChange);
  return (
    <div className="duet-segmented" role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((o) => {
        const on = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className="duet-segment"
            onClick={() => onValueChange(o.value)}
          >
            {on ? (
              <motion.span
                layoutId={reduced ? undefined : `${id}-pill`}
                className="duet-segment-pill"
                aria-hidden="true"
                transition={TILE}
              />
            ) : null}
            {Icon ? <Icon /> : null}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Colour choices as round swatches (a radio group). `color` "clear" draws the no-tint swatch. */
export function DuetSwatches<T extends string>({
  value,
  onValueChange,
  options,
  label,
}: {
  value: T;
  onValueChange: (v: T) => void;
  options: { value: T; label: string; color: string }[];
  label: string;
}) {
  const onKeyDown = useRadioKeys(options, value, onValueChange);
  return (
    <div className="duet-swatches" role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          aria-label={o.label}
          tabIndex={o.value === value ? 0 : -1}
          className="duet-swatch"
          data-clear={o.color === "clear" ? "" : undefined}
          style={{ "--duet-swatch": o.color } as React.CSSProperties}
          onClick={() => onValueChange(o.value)}
        />
      ))}
    </div>
  );
}

/** A themed listbox in a glass popover: never a native <select>. ↑/↓, Home/End, type to jump, Enter to choose. */
export function DuetSelect<T extends string>({
  value,
  onValueChange,
  options,
  label,
}: {
  value: T;
  onValueChange: (v: T) => void;
  options: { value: T; label: string; lang?: string }[];
  label: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const [button, setButton] = React.useState<HTMLButtonElement | null>(null);
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const getButton = () => button;
  const current = options.find((o) => o.value === value) ?? options[0];
  const typed = React.useRef({ text: "", at: 0 });

  const show = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const choose = (i: number) => {
    const o = options[i];
    if (o) onValueChange(o.value);
    setOpen(false);
    button?.focus();
  };

  React.useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => listRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(raf);
  }, [open]);

  const onListKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") setActive((a) => Math.min(options.length - 1, a + 1));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(0, a - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(options.length - 1);
    else if (e.key === "Enter" || e.key === " ") choose(active);
    else if (e.key === "Tab") setOpen(false);
    else if (e.key.length === 1) {
      const now = e.timeStamp;
      typed.current.text = now - typed.current.at > 600 ? e.key : typed.current.text + e.key;
      typed.current.at = now;
      const j = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text.toLowerCase()));
      if (j >= 0) setActive(j);
      return;
    } else return;
    e.preventDefault();
  };

  return (
    <>
      <button
        ref={setButton}
        type="button"
        className="duet-select"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-label={`${label}: ${current?.label ?? ""}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            show();
          }
        }}
      >
        <span lang={current?.lang}>{current?.label}</span>
        <ChevronRight />
      </button>
      <Popover
        open={open}
        anchor={getButton}
        placement="bottom-end"
        offset={8}
        className="duet-listbox-pop"
        label={label}
        onClose={(reason) => {
          setOpen(false);
          if (reason === "escape") button?.focus();
        }}
        ignore={[getButton]}
      >
        <div
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          tabIndex={-1}
          className="duet-listbox"
          aria-activedescendant={`${id}-opt-${active}`}
          onKeyDown={onListKey}
        >
          {options.map((o, i) => (
            <div
              key={o.value}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={o.value === value}
              className="duet-option"
              data-active={i === active ? "" : undefined}
              lang={o.lang}
              onPointerMove={() => setActive(i)}
              onClick={() => choose(i)}
            >
              <span className="duet-option-label">{o.label}</span>
              {o.value === value ? <Check /> : null}
            </div>
          ))}
        </div>
      </Popover>
    </>
  );
}
