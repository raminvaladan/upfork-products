"use client";

import { Clock3, Flame, Sparkles, Ticket } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Money } from "@/components/domain/money";
import { DishImage } from "@/components/media/dish-image";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { useDb, useNow } from "@/store/hooks";
import { buildSlides, type PromoWindow, type Slide } from "./promos";

/**
 * Promotions running now (with a live countdown), upcoming ones, and the bestsellers, drawn with the dish
 * art. "strip" sits under the order board; "hero" fills the customer display's welcome screen.
 */
export function PromoCarousel({ variant = "strip", interval = 7000, className }: { variant?: "strip" | "hero"; interval?: number; className?: string }) {
  const now = useNow(1000);
  const reduce = useReducedMotion();
  const minute = Math.floor(now / 60_000);
  const promotions = useDb((d) => d.promotions);
  const items = useDb((d) => d.items);
  const categories = useDb((d) => d.categories);
  const slides = useMemo(() => (minute ? buildSlides({ promotions, items, categories }, minute * 60_000, variant === "hero" ? 5 : 4) : []), [minute, promotions, items, categories, variant]);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => i + 1), interval);
    return () => window.clearInterval(id);
  }, [slides.length, interval]);
  if (!slides.length) return null;
  const at = index % slides.length;
  const slide = slides[at];
  return (
    <section className={cn("relative isolate overflow-hidden", className)} aria-roledescription="carousel">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={slide.id}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
          transition={{ duration: 0.48, ease: [0.2, 0.8, 0.2, 1] }}
          className="h-full"
          aria-live="off"
        >
          <SlideView slide={slide} variant={variant} now={now} />
        </motion.div>
      </AnimatePresence>
      {slides.length > 1 ? (
        <div className={cn("absolute flex gap-1.5", variant === "hero" ? "inset-x-0 bottom-0 justify-center" : "end-6 bottom-4")} aria-hidden>
          {slides.map((s, i) => (
            <span key={s.id} className={cn("h-1.5 rounded-full transition-all duration-500", i === at ? "w-6 bg-primary" : "w-1.5 bg-foreground/20")} />
          ))}
        </div>
      ) : null}
    </section>
  );
}

function SlideView({ slide, variant, now }: { slide: Slide; variant: "strip" | "hero"; now: number }) {
  const t = useTranslations("display.promo");
  const tk = useTranslations("data.promotionKind");
  const l = useL();
  const hero = variant === "hero";
  const itemId = slide.kind === "dish" ? slide.item.id : slide.itemId;
  const title = slide.kind === "dish" ? l.t(slide.item.name) : l.t(slide.promo.name);
  const body = slide.kind === "dish" ? l.t(slide.item.description) : l.t(slide.promo.description);
  return (
    <div className={cn("flex h-full items-center", hero ? "flex-col gap-6 text-center" : "gap-8 px-8")}>
      {itemId ? (
        <div className="relative shrink-0">
          <span aria-hidden className="absolute inset-[12%] -z-10 rounded-full bg-primary/20 blur-2xl" />
          <DishImage itemId={itemId} size={hero ? 300 : 168} title={title} className={hero ? "max-md:size-[220px]!" : undefined} />
        </div>
      ) : null}
      <div className={cn("min-w-0", hero ? "max-w-2xl" : "flex-1")}>
        <p className={cn("inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 font-semibold text-accent-foreground", hero ? "text-base" : "text-sm")}>
          {slide.kind === "dish" ? <Flame className="size-4" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
          {slide.kind === "dish" ? t("bestseller") : tk(slide.promo.kind)}
        </p>
        <h3 className={cn("mt-3 font-display leading-tight font-semibold text-balance", hero ? "text-4xl md:text-5xl" : "text-[2.25rem]")}>{title}</h3>
        <p className={cn("mt-2 text-muted-foreground", hero ? "text-lg md:text-xl" : "line-clamp-2 text-lg")}>{body}</p>
        <div className={cn("mt-4 flex flex-wrap items-center gap-3", hero && "justify-center")}>
          {slide.kind === "dish" ? (
            <Money value={slide.item.price.amount} className={cn("font-semibold text-primary-ink", hero ? "text-3xl" : "text-2xl")} />
          ) : (
            <>
              <Countdown window={slide.window} now={now} large={hero} />
              {slide.promo.code ? (
                <span className="inline-flex items-center gap-2 rounded-lg border border-dashed border-primary-ink px-3 py-1.5 text-lg font-semibold text-primary-ink">
                  <Ticket className="size-4" aria-hidden />
                  {t("code")}{" "}
                  <bdi dir="ltr" className="font-mono">
                    {slide.promo.code}
                  </bdi>
                </span>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Countdown({ window: w, now, large }: { window: PromoWindow; now: number; large: boolean }) {
  const t = useTranslations("display.promo");
  const fmt = useFormat();
  let text: string;
  if (w.state === "on") {
    if (w.until === null) return null;
    const secs = Math.max(0, (w.until - now) / 1000);
    text = t("endsIn", { time: secs < 3600 ? fmt.clock(secs) : fmt.duration(secs / 60) });
  } else {
    const mins = (w.from - now) / 60_000;
    text = mins < 180 ? t("startsIn", { time: mins < 60 ? fmt.clock(mins * 60) : fmt.duration(mins) }) : t("startsAt", { time: fmt.time(w.from) });
  }
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-semibold tabular-nums", w.state === "on" ? "bg-chip-success text-chip-success-foreground" : "bg-chip-info text-chip-info-foreground", large ? "text-xl" : "text-lg")}>
      <Clock3 className="size-[1.1em]" aria-hidden />
      {text}
    </span>
  );
}
