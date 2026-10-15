"use client";

import { Check, Rocket } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useFigures } from "@/features/reports/ui/use-figures";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";

const STEPS = ["basics", "floor", "menu", "taxes", "team"] as const;

/** Shown at the top of the dashboard until onboarding is complete. */
export function SetupProgress() {
  const t = useTranslations("dashboard.setup");
  const f = useFigures();
  const done = useDb((d) => d.demo.onboardingDone);
  const steps = useDb((d) => d.demo.onboardingSteps);
  if (done) return null;
  const count = STEPS.filter((s) => steps[s]).length;
  const next = STEPS.find((s) => !steps[s]);
  return (
    <section className="mb-4 flex flex-col gap-4 rounded-lg border border-primary/30 bg-accent/50 p-4 shadow-xs md:flex-row md:items-center md:gap-6 md:px-5" aria-label={t("title")} data-print-hide>
      <div className="flex min-w-0 items-center gap-3 md:w-72 md:shrink-0">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
          <Rocket className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[0.9375rem] font-semibold">{t("title")}</h2>
          <p className="text-[0.8125rem] text-muted-foreground">{t("progress", { done: f.count(count), total: f.count(STEPS.length) })}</p>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <Progress value={(count / STEPS.length) * 100} className="h-1.5" aria-label={t("title")} />
        <ol className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
          {STEPS.map((s) => (
            <li key={s} className={cn("inline-flex items-center gap-1.5 text-xs", steps[s] ? "text-muted-foreground" : "font-medium text-foreground")}>
              <span className={cn("grid size-4 place-items-center rounded-full border", steps[s] ? "border-transparent bg-success text-success-foreground" : "border-border bg-card")}>
                {steps[s] ? <Check className="size-2.5" strokeWidth={3} /> : null}
              </span>
              {t(`steps.${s}`)}
            </li>
          ))}
        </ol>
      </div>
      <Button asChild size="sm" className="shrink-0 self-start md:self-center">
        <Link href="/onboarding">{next ? t("continue", { step: t(`steps.${next}`) }) : t("finish")}</Link>
      </Button>
    </section>
  );
}
