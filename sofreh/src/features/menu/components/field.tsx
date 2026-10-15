"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";

/** A form field: label (with an optional counter or extra on the end), the control, a hint or the error. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  end,
  children,
  className,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  /** A key in menu.validation (or already-translated text when it contains a space). */
  error?: string;
  end?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const tv = useTranslations("menu.validation");
  const message = error ? (error.includes(" ") ? error : tv(error)) : null;
  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </label>
        {end}
      </div>
      {children}
      {message ? (
        <p className="text-xs text-destructive-ink" role="alert">
          {message}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** "42 / 90", turning pomegranate past the limit. */
export function Counter({ value, max }: { value: string; max: number }) {
  const fmt = useFormat();
  const n = value.length;
  return (
    <span className={cn("text-[11px] tabular-nums", n > max ? "font-semibold text-destructive-ink" : n > max * 0.85 ? "text-warning-ink" : "text-muted-foreground")} aria-live="polite">
      {fmt.integer(n)} / {fmt.integer(max)}
    </span>
  );
}

/** A titled block inside an editor tab. */
export function Panel({ title, description, actions, children, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-lg border bg-card p-5 shadow-xs", className)}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[0.9375rem] font-semibold">{title}</h2>
          {description ? <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{description}</p> : null}
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}
