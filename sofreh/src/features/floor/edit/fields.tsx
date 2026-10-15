"use client";

/** Small form pieces for the properties panel: labelled rows, number fields and the geometry block. */
import { useTranslations } from "next-intl";
import { useId, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { itemDraft, itemOf, useEditor, type Key } from "./editor-store";

export function Field({ label, children, className, htmlFor }: { label: string; children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={htmlFor} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

export function NumField({ label, value, onChange, min, max, step = 1, suffix }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string }) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id}>
      <div className="relative">
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          dir="ltr"
          value={Number.isFinite(value) ? value : ""}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (Number.isFinite(v)) onChange(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v)));
          }}
          className="h-8 pe-7 text-sm tabular-nums"
        />
        {suffix ? <span className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{suffix}</span> : null}
      </div>
    </Field>
  );
}

/** Position, size and rotation of one item. */
export function Geometry({ k }: { k: Key }) {
  const t = useTranslations("floor.edit.props");
  const it = useEditor((s) => (s.layout ? itemOf(s.layout, k) : undefined));
  const commit = useEditor((s) => s.commit);
  if (!it) return null;
  const set = (field: "x" | "y" | "w" | "h" | "rotation", v: number) =>
    commit((l) => {
      const d = itemDraft(l, k);
      if (d) d[field] = field === "rotation" ? ((v % 360) + 360) % 360 : v;
    }, `${k}:${field}`);
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <NumField label={t("x")} value={it.x} onChange={(v) => set("x", v)} />
      <NumField label={t("y")} value={it.y} onChange={(v) => set("y", v)} />
      <NumField label={t("w")} value={it.w} onChange={(v) => set("w", v)} min={8} max={1600} />
      <NumField label={t("h")} value={it.h} onChange={(v) => set("h", v)} min={8} max={1000} />
      <NumField label={t("rotation")} value={it.rotation} onChange={(v) => set("rotation", v)} step={15} suffix="°" />
    </div>
  );
}
