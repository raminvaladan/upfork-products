"use client";

import { ChefHat, ChevronUp, CreditCard, Loader2, PauseCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Course, PosDraft } from "@/mock/types";
import { isChargeLine } from "../lib/draft-math";
import { useTicketActions } from "../use-ticket-actions";

const FOOD: Course[] = ["starter", "main", "dessert"];

/** Hold · Send to kitchen (a split button "Fire starters / Fire mains…" when courses are waiting) · Charge. */
export function TicketActions({ draft, due, className }: { draft: PosDraft; due: number; className?: string }) {
  const t = useTranslations("pos.actions");
  const td = useTranslations("data.course");
  const fmt = useFormat();
  const { hold, send, charge } = useTicketActions();
  const [busy, setBusy] = useState<"send" | "charge" | null>(null);
  const unsent = useMemo(() => draft.lines.filter((l) => !l.sentAt && !l.voided && !isChargeLine(l)), [draft.lines]);
  const courses = useMemo(() => FOOD.filter((c) => unsent.some((l) => l.course === c)), [unsent]);
  const split = courses.length >= 2;
  const count = unsent.reduce((s, l) => s + l.qty, 0);
  const has = draft.lines.some((l) => !l.voided && !isChargeLine(l));

  const run = async (kind: "send" | "charge", fn: () => Promise<unknown>) => {
    setBusy(kind);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={cn("flex items-stretch gap-2", className)}>
      <Button variant="outline" size="2xl" className="w-14 shrink-0 flex-col gap-0.5 px-0 text-[11px] font-semibold sm:w-16" onClick={hold} disabled={!has} aria-keyshortcuts="Control+H Meta+H">
        <PauseCircle className="size-5" />
        {t("hold")}
      </Button>
      {split ? (
        <div className="flex min-w-0 flex-1">
          <Button variant="ink" size="2xl" className="min-w-0 flex-1 flex-col items-stretch gap-0 rounded-e-none px-2 leading-tight" disabled={!!busy} onClick={() => run("send", () => send([courses[0]]))}>
            <span className="flex items-center justify-center gap-1 text-[11px] font-semibold tracking-wide uppercase opacity-75">
              {busy === "send" ? <Loader2 className="size-3.5 animate-spin" /> : <ChefHat className="size-3.5" />}
              {t("fireCaption")}
            </span>
            <span className="truncate text-center text-[0.9375rem]">{td(courses[0])}</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ink" size="2xl" className="w-11 shrink-0 rounded-s-none border-s border-background/20 px-0" aria-label={t("fireMenu")} disabled={!!busy}>
                <ChevronUp />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="end" className="w-60">
              <DropdownMenuLabel className="text-xs text-muted-foreground">{t("fireMenu")}</DropdownMenuLabel>
              {courses.map((c) => (
                <DropdownMenuItem key={c} className="min-h-11" onSelect={() => void run("send", () => send([c]))}>
                  <ChefHat />
                  {t("fire", { course: td(c) })}
                  <DropdownMenuShortcut className="tabular-nums">{fmt.integer(unsent.filter((l) => l.course === c).reduce((s, l) => s + l.qty, 0))}</DropdownMenuShortcut>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="min-h-11 font-semibold" onSelect={() => void run("send", () => send("all"))}>
                {t("sendAll")}
                <DropdownMenuShortcut>⌘↵</DropdownMenuShortcut>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : (
        <Button variant="ink" size="2xl" className="min-w-0 flex-1 gap-1.5 px-2.5 text-sm" disabled={!count || !!busy} onClick={() => run("send", () => send("all"))} aria-keyshortcuts="Control+Enter Meta+Enter">
          {busy === "send" ? <Loader2 className="animate-spin" /> : <ChefHat />}
          <span className="truncate">{draft.orderId && count ? t("sendNew", { count }) : t("send")}</span>
        </Button>
      )}
      <Button size="2xl" className="w-[38%] min-w-0 shrink-0 flex-col items-stretch gap-0 px-3 leading-tight" disabled={!has || !!busy} onClick={() => run("charge", charge)} aria-keyshortcuts="Control+P Meta+P">
        <span className="flex items-center justify-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase opacity-80">
          {busy === "charge" ? <Loader2 className="size-3.5 animate-spin" /> : <CreditCard className="size-3.5" />}
          {t("charge")}
        </span>
        <span className="truncate text-center text-base font-bold tabular-nums">{fmt.money(due)}</span>
      </Button>
    </div>
  );
}
