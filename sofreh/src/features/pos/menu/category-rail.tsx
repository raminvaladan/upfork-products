"use client";

import { LayoutGrid, Layers, Star, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { DishImage } from "@/components/media/dish-image";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { useCategoryParam, usePosUi } from "../state";
import { useMenu } from "./use-menu";

type Entry = { id: string; label: string; count: number; hero?: string; icon?: LucideIcon; tint?: string };

/** Favourites, Combos, All, then the menu's categories — each with its hero dish and a dish count. */
function useEntries(): Entry[] {
  const t = useTranslations("pos.rail");
  const l = useL();
  const { cats, counts, favs, combos, list } = useMenu();
  return [
    { id: "favourites", label: t("favourites"), count: favs.length, icon: Star, tint: "var(--accent)" },
    { id: "combos", label: t("combos"), count: combos.length, icon: Layers, tint: "var(--chip-plum)" },
    { id: "all", label: t("all"), count: list.length, icon: LayoutGrid, tint: "var(--muted)" },
    ...cats.map((c) => ({ id: c.id, label: l.t(c.name), count: counts.get(c.id) ?? 0, hero: c.heroImageId })),
  ];
}

function EntryArt({ e, size }: { e: Entry; size: number }) {
  if (e.hero) return <DishImage itemId={e.hero} size={size} />;
  const Ico = e.icon!;
  return (
    <span className="grid place-items-center rounded-full" style={{ width: size * 0.86, height: size * 0.86, margin: size * 0.07, background: e.tint }}>
      <Ico className="size-6 text-foreground/75" strokeWidth={1.75} />
    </span>
  );
}

/** ≥ 1280 px: the vertical rail on the start side (112 px). */
export function CategoryRail({ className }: { className?: string }) {
  const t = useTranslations("pos.rail");
  const fmt = useFormat();
  const entries = useEntries();
  const [category, setCategory] = useCategoryParam();
  const setUi = usePosUi((s) => s.set);
  return (
    <nav aria-label={t("label")} className={cn("w-[112px] shrink-0 flex-col gap-1 overflow-y-auto border-e bg-card/40 px-2 py-3 no-scrollbar", className)}>
      {entries.map((e, i) => {
        const active = category === e.id;
        return (
          <button
            key={e.id}
            type="button"
            aria-current={active ? "true" : undefined}
            onClick={() => {
              void setCategory(e.id);
              setUi({ query: "" });
            }}
            className={cn(
              "group relative flex min-h-[104px] flex-col items-center gap-1 rounded-xl px-1 py-2 text-center transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/35",
              active ? "bg-accent text-accent-foreground ring-[1.5px] ring-primary-ink" : "hover:bg-muted",
              i === 2 && "mb-2 after:absolute after:inset-x-4 after:-bottom-1.5 after:h-px after:bg-border",
            )}
          >
            <span className="transition-transform duration-200 ease-[var(--ease-soft)] group-hover:-translate-y-0.5 group-active:scale-95">
              <EntryArt e={e} size={60} />
            </span>
            <span className="line-clamp-2 w-full text-xs leading-tight font-semibold">{e.label}</span>
            <span className={cn("text-[11px] tabular-nums", active ? "text-accent-foreground/75" : "text-muted-foreground")}>{fmt.integer(e.count)}</span>
          </button>
        );
      })}
    </nav>
  );
}

/** < 1280 px: the same categories as a horizontal scroller above the grid. */
export function CategoryStrip({ className }: { className?: string }) {
  const t = useTranslations("pos.rail");
  const fmt = useFormat();
  const entries = useEntries();
  const [category, setCategory] = useCategoryParam();
  const setUi = usePosUi((s) => s.set);
  return (
    <nav aria-label={t("label")} className={cn("shrink-0 border-b", className)}>
      <div className="flex gap-1.5 overflow-x-auto px-3 py-2 no-scrollbar md:px-4">
        {entries.map((e) => {
          const active = category === e.id;
          return (
            <button
              key={e.id}
              type="button"
              aria-current={active ? "true" : undefined}
              onClick={() => {
                void setCategory(e.id);
                setUi({ query: "" });
              }}
              className={cn(
                "flex h-14 shrink-0 items-center gap-2 rounded-full border ps-1 pe-4 text-sm font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/35",
                active ? "border-primary-ink bg-accent text-accent-foreground" : "bg-card hover:bg-muted",
              )}
            >
              <EntryArt e={e} size={46} />
              {e.label}
              <span className={cn("text-xs font-medium tabular-nums", active ? "text-accent-foreground/75" : "text-muted-foreground")}>{fmt.integer(e.count)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
