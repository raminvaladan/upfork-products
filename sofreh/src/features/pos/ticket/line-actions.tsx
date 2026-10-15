"use client";

import { Armchair, Ban, Copy, Layers, Pencil, Percent, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Course, OrderLine } from "@/mock/types";
import { useLineActions } from "./use-line-actions";
import { useVoid } from "./void-dialog";

const COURSES: Course[] = ["starter", "main", "dessert", "drink"];
const PRESETS = [10, 15, 20, 50, 100];

function Act({ icon, children, onClick, danger }: { icon: ReactNode; children: ReactNode; onClick?: () => void; danger?: boolean }) {
  return (
    <Button type="button" variant={danger ? "soft-danger" : "outline"} className="h-11 shrink-0 gap-1.5 rounded-lg px-3" onClick={onClick}>
      {icon}
      {children}
    </Button>
  );
}

/** The selected line's actions: edit, duplicate, seat, course, discount, remove / void. */
export function LineActionBar({ line, guests }: { line: OrderLine; guests: number }) {
  const t = useTranslations("pos.ticket.line");
  const tt = useTranslations("pos.ticket");
  const td = useTranslations("data");
  const fmt = useFormat();
  const a = useLineActions();
  const openVoid = useVoid((s) => s.open);
  const sent = !!line.sentAt;
  const pill = (on: boolean) => cn("h-11 min-w-11 rounded-lg border px-3 text-sm font-semibold tabular-nums transition-colors", on ? "border-transparent bg-accent text-accent-foreground ring-[1.5px] ring-primary-ink" : "bg-card hover:bg-muted");
  return (
    <div className="flex gap-1.5 overflow-x-auto bg-accent/60 px-3 pt-0.5 pb-2.5 no-scrollbar">
      {!sent && line.itemId ? <Act icon={<Pencil className="size-4" />} onClick={() => a.edit(line)}>{t("edit")}</Act> : null}
      <Act icon={<Copy className="size-4" />} onClick={() => a.duplicate(line)}>
        {t("duplicate")}
      </Act>
      {!sent && guests > 0 ? (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="h-11 shrink-0 gap-1.5 rounded-lg px-3">
              <Armchair className="size-4" />
              {line.seat ? tt("seat", { n: fmt.integer(line.seat) }) : t("seat")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto max-w-72 p-2">
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t("seat")}>
              {[undefined, ...Array.from({ length: Math.min(guests, 12) }, (_, i) => i + 1)].map((s) => (
                <button key={s ?? "shared"} type="button" role="radio" aria-checked={line.seat === s} onClick={() => a.setSeat(line, s)} className={pill(line.seat === s)}>
                  {s === undefined ? tt("shared") : fmt.integer(s)}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      ) : null}
      {!sent ? (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="h-11 shrink-0 gap-1.5 rounded-lg px-3">
              <Layers className="size-4" />
              {td(`courseOne.${line.course}`)}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2">
            <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={t("course")}>
              {COURSES.map((c) => (
                <button key={c} type="button" role="radio" aria-checked={line.course === c} onClick={() => a.setCourse(line, c)} className={pill(line.course === c)}>
                  {td(`courseOne.${c}`)}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      ) : null}
      {!sent ? (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="h-11 shrink-0 gap-1.5 rounded-lg px-3">
              <Percent className="size-4" />
              {t("discount")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto max-w-80 p-2">
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => {
                const on = line.discount?.kind === "percent" && line.discount.value === p;
                return (
                  <button key={p} type="button" aria-pressed={on} onClick={() => void a.setDiscount(line, { kind: "percent", value: p })} className={pill(on)}>
                    {p === 100 ? t("comp") : fmt.percent(p / 100)}
                  </button>
                );
              })}
              {line.discount ? (
                <button type="button" onClick={() => void a.setDiscount(line, null)} className={cn(pill(false), "text-muted-foreground")}>
                  {t("noDiscount")}
                </button>
              ) : null}
            </div>
          </PopoverContent>
        </Popover>
      ) : null}
      {sent ? (
        <Act danger icon={<Ban className="size-4" />} onClick={() => openVoid(line)}>
          {t("void")}
        </Act>
      ) : (
        <Act danger icon={<Trash2 className="size-4" />} onClick={() => a.remove(line)}>
          {t("remove")}
        </Act>
      )}
    </div>
  );
}
