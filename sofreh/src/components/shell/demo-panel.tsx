"use client";

import { AnimatePresence, motion } from "motion/react";
import { Beaker, ChefHat, Crown, FastForward, Fish, MonitorUp, Users, Utensils, WifiOff, X, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { confirmDialog } from "@/components/domain/confirm";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { site } from "@/config/site";
import { useFormat } from "@/hooks/use-format";
import { scenarios, type ScenarioId } from "@/mock/simulation/scenarios";
import { jumpForward, setFailureRate, setLatency, setOffline } from "@/store/actions/demo";
import { commit, resetDemo } from "@/store/db";
import { useDb, useReady } from "@/store/hooks";
import { useDemoPanel } from "./demo-panel-store";

const scenarioIcons: Record<ScenarioId, LucideIcon> = { dinnerRush: Utensils, vipArrives: Crown, salmonRunsOut: Fish, largeParty: Users, kitchenBehind: ChefHat };

export function openMultiScreen(locale: string) {
  const w = Math.floor(window.screen.availWidth / 3);
  const h = window.screen.availHeight;
  window.open(`/${locale}/pos`, "sofreh-pos", `popup,width=${w},height=${h},left=0,top=0`);
  window.open(`/${locale}/kds`, "sofreh-kds", `popup,width=${w},height=${h},left=${w},top=0`);
  window.open(`/${locale}/display/board`, "sofreh-board", `popup,width=${w},height=${h},left=${w * 2},top=0`);
}

/** `offlineBanner={false}`: the page shows its own offline banner (the POS does). */
export function DemoPanel({ offlineBanner = true }: { offlineBanner?: boolean } = {}) {
  const t = useTranslations("demo");
  const locale = useLocale();
  const fmt = useFormat();
  const { open, setOpen } = useDemoPanel();
  const ready = useReady();
  const demo = useDb((d) => d.demo);
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!demo) return;
    if (demo.offline) wasOffline.current = true;
    else if (wasOffline.current) {
      wasOffline.current = false;
      if (demo.queuedOffline) {
        toast.success(t("synced", { count: fmt.integer(demo.queuedOffline) }));
        commit((d) => void (d.demo.queuedOffline = 0), { label: "offline.sync" });
      }
    }
  }, [demo, t, fmt]);

  if (!site.demo.enabled || !ready || !demo) return null;
  const run = (id: ScenarioId) => {
    commit((d) => scenarios[id](d), { label: `scenario.${id}` });
    toast(t("started", { name: t(`scenario.${id}`) }));
  };

  return (
    <>
      {demo.offline && offlineBanner ? (
        <div className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 bg-foreground py-1.5 text-xs font-medium text-background" role="status">
          <WifiOff className="size-3.5" />
          {t("queued", { count: fmt.integer(demo.queuedOffline) })}
        </div>
      ) : null}
      <AnimatePresence>
        {open ? (
          <motion.aside
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
            className="fixed start-4 bottom-4 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border bg-popover shadow-lg"
            aria-label={t("title")}
            data-print-hide
          >
            <header className="flex items-start justify-between gap-2 border-b bg-muted/40 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <Beaker className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{t("title")}</p>
                  <p className="text-[11px] text-muted-foreground">{t("subtitle")}</p>
                </div>
              </div>
              <Button size="icon-xs" variant="ghost" onClick={() => setOpen(false)} aria-label="Close">
                <X />
              </Button>
            </header>
            <div className="max-h-[70vh] space-y-4 overflow-y-auto p-4">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-medium">{t("latency")}</span>
                  <span className="text-muted-foreground tabular-nums">{t("latencyValue", { min: fmt.integer(demo.latency[0]), max: fmt.integer(demo.latency[1]) })}</span>
                </div>
                <Slider min={0} max={2000} step={50} value={demo.latency} onValueChange={(v) => setLatency([v[0], v[1]] as [number, number])} />
              </div>
              <label className="flex items-center justify-between gap-3">
                <span>
                  <span className="block text-sm font-medium">{t("failure")}</span>
                  <span className="text-xs text-muted-foreground">{t("failureHint")}</span>
                </span>
                <Switch checked={demo.failureRate > 0} onCheckedChange={(v) => setFailureRate(v ? 0.35 : 0)} />
              </label>
              <label className="flex items-center justify-between gap-3">
                <span>
                  <span className="block text-sm font-medium">{t("offline")}</span>
                  <span className="text-xs text-muted-foreground">{t("offlineHint")}</span>
                </span>
                <Switch checked={demo.offline} onCheckedChange={(v) => setOffline(v)} />
              </label>
              <div>
                <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("scenarios")}</p>
                <div className="grid grid-cols-1 gap-1.5">
                  {(Object.keys(scenarios) as ScenarioId[]).map((id) => {
                    const Ico = scenarioIcons[id];
                    return (
                      <button key={id} type="button" onClick={() => run(id)} className="flex items-center gap-3 rounded-lg border px-3 py-2 text-start transition-colors hover:bg-muted">
                        <Ico className="size-4 text-primary-ink" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">{t(`scenario.${id}`)}</span>
                          <span className="block truncate text-xs text-muted-foreground">{t(`scenarioHint.${id}`)}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" variant="outline" onClick={() => jumpForward(30)}>
                  <FastForward className="rtl:-scale-x-100" />
                  {t("jump")}
                </Button>
                <Button size="sm" variant="outline" onClick={() => openMultiScreen(locale)}>
                  <MonitorUp />
                  {t("multiScreen")}
                </Button>
              </div>
              <div className="flex items-center justify-between border-t pt-3">
                <span className="font-mono text-[11px] text-muted-foreground">{t("seed", { seed: demo.seed })}</span>
                <Button
                  size="xs"
                  variant="soft-danger"
                  onClick={async () => {
                    if (await confirmDialog({ title: t("reset"), destructive: true, confirmLabel: t("reset") })) resetDemo();
                  }}
                >
                  {t("reset")}
                </Button>
              </div>
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </>
  );
}
