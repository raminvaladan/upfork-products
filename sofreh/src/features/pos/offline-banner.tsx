"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { setOffline } from "@/store/actions/demo";
import { useDb } from "@/store/hooks";

/** "Offline — 3 orders queued": orders keep working and sync when the register reconnects (the demo's offline switch). */
export function OfflineBanner() {
  const t = useTranslations("pos.offline");
  const offline = useDb((d) => d.demo.offline);
  const queued = useDb((d) => d.demo.queuedOffline);
  if (!offline) return null;
  return (
    <div role="status" className="flex h-11 shrink-0 items-center justify-center gap-3 bg-foreground px-3 text-sm font-medium text-background">
      <WifiOff className="size-4" />
      <span className="truncate">{t("banner", { count: queued })}</span>
      <Button size="sm" variant="secondary" className="h-8" onClick={() => setOffline(false)}>
        <RefreshCw />
        {t("reconnect")}
      </Button>
    </div>
  );
}
