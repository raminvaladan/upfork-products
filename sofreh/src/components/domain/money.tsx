"use client";

import type { ReactNode } from "react";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";

/** An amount in the store currency: tabular figures, isolated direction (safe inside Persian text). */
export function Money({ value, className, compact, sign, muted }: { value: number; className?: string; compact?: boolean; sign?: boolean; muted?: boolean }) {
  const fmt = useFormat();
  return (
    <bdi className={cn("tabular-nums", muted && "text-muted-foreground", className)} dir={fmt.locale === "fa" ? "rtl" : "ltr"}>
      {fmt.money(value, { compact, sign })}
    </bdi>
  );
}

/** Codes, phones and other left-to-right strings inside right-to-left text. */
export function Ltr({ children, className, mono }: { children: ReactNode; className?: string; mono?: boolean }) {
  return (
    <bdi dir="ltr" className={cn(mono && "font-mono", className)}>
      {children}
    </bdi>
  );
}
