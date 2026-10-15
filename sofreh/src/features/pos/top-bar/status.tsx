"use client";

import { PauseCircle, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { useDb, useNow } from "@/store/hooks";
import { heldTickets } from "../selectors";
import { usePosUi } from "../state";
import { useOperator } from "../use-pos";

export function Clock({ className }: { className?: string }) {
  const fmt = useFormat();
  const now = useNow(1000);
  return (
    <time className={cn("font-mono text-base font-semibold tabular-nums", className)} suppressHydrationWarning>
      {now ? fmt.time(now) : "--:--"}
    </time>
  );
}

/** Online / offline (the demo's offline switch) with the queued-order count. */
export function NetworkDot() {
  const t = useTranslations("pos.topbar");
  const offline = useDb((d) => d.demo.offline);
  const queued = useDb((d) => d.demo.queuedOffline);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="relative grid size-8 place-items-center" role="status" aria-label={offline ? t("networkOffline", { count: queued }) : t("networkOnline")}>
          <span className={cn("size-2.5 rounded-full", offline ? "bg-destructive" : "bg-success")} />
          {!offline ? <span className="absolute size-2.5 animate-ping rounded-full bg-success/60 motion-reduce:hidden" /> : null}
        </span>
      </TooltipTrigger>
      <TooltipContent>{offline ? t("networkOffline", { count: queued }) : t("networkOnline")}</TooltipContent>
    </Tooltip>
  );
}

export function HeldButton({ compact }: { compact?: boolean }) {
  const t = useTranslations("pos.topbar");
  const fmt = useFormat();
  const drafts = useDb((d) => d.drafts);
  const count = useMemo(() => heldTickets(drafts).length, [drafts]);
  const set = usePosUi((s) => s.set);
  return (
    <Button variant="ghost" className={cn("relative h-12 gap-2 rounded-full px-3", compact && "w-12 px-0")} onClick={() => set({ panel: "held" })} aria-label={t("heldCount", { count })}>
      <PauseCircle className="size-5" />
      {!compact ? <span className="text-sm">{t("held")}</span> : null}
      <span className={cn("grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold tabular-nums", count ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground", compact && "absolute -end-0.5 -top-0.5")}>{fmt.integer(count)}</span>
    </Button>
  );
}

export function SearchButton() {
  const t = useTranslations("pos.topbar");
  const set = usePosUi((s) => s.set);
  return (
    <Button variant="ghost" size="icon-xl" className="rounded-full" aria-label={t("search")} onClick={() => set({ focusSearch: Date.now() })}>
      <Search />
    </Button>
  );
}

/** The operator's avatar: tap to hand the register over with a PIN. */
export function StaffButton({ showName }: { showName?: boolean }) {
  const t = useTranslations("pos.topbar");
  const l = useL();
  const op = useOperator();
  const set = usePosUi((s) => s.set);
  if (!op.staff) return null;
  return (
    <button
      type="button"
      onClick={() => set({ panel: "staff" })}
      className="flex h-12 items-center gap-2 rounded-full border bg-card ps-1 pe-1 text-start transition-colors hover:bg-muted xl:pe-3"
      aria-label={t("switchStaff", { name: l.name(op.staff) })}
    >
      <PersonAvatar name={op.staff.name} seed={op.staff.id} size="lg" />
      {showName ? (
        <span className="hidden min-w-0 leading-tight xl:block">
          <span className="block max-w-28 truncate text-sm font-medium">{l.name(op.staff)}</span>
          <span className="block text-[11px] text-muted-foreground">{l.t(op.role?.name)}</span>
        </span>
      ) : null}
    </button>
  );
}
