"use client";

import { ArrowUpRight, ChevronDown, Pin, PinOff } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons/icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { allNavItems, navGroups, type BadgeKey, type NavItem } from "@/config/nav";
import { site } from "@/config/site";
import { useFormat } from "@/hooks/use-format";
import { Link, usePathname } from "@/i18n/navigation";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { useDb, useNow, useReady } from "@/store/hooks";
import { badgeCounts, effectiveRole } from "@/store/selectors";
import { useUi } from "@/store/ui";

const urgent: BadgeKey[] = ["lateTickets"];

export function isActivePath(pathname: string, item: NavItem) {
  const paths = [item.href.split("?")[0], ...(item.match ?? [])];
  return paths.some((p) => pathname === p || (!item.exact && p !== "/" && pathname.startsWith(`${p}/`)));
}

export function useNavBadges() {
  const ready = useReady();
  const now = useNow(5000);
  const db = useDb((d) => d);
  return useMemo(() => (ready && now ? badgeCounts(db, now) : null), [db, now, ready]);
}

export function SidebarNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const badges = useNavBadges();
  const { pinned, togglePin, viewAs } = useUi();
  const role = useDb((d) => (d.roles ? effectiveRole(d, viewAs) : undefined));
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const fmt = useFormat();
  const tipSide = useLocale() === "fa" ? "left" : "right";

  const allowed = (item: NavItem) => !item.resource || !role || can(role, item.resource, "view");
  const pinnedItems = allNavItems.filter((i) => pinned.includes(i.key) && allowed(i));
  const groups = [
    ...(pinnedItems.length ? [{ key: "pinned", items: pinnedItems, showcase: false }] : []),
    ...navGroups.filter((g) => !g.showcase || site.showcasePages).map((g) => ({ ...g, items: g.items.filter(allowed) })),
  ].filter((g) => g.items.length);

  return (
    <nav aria-label="Main" className="flex flex-col gap-1 px-3 pb-4">
      {groups.map((g) => {
        const isClosed = closed[g.key];
        return (
          <div key={g.key} className="pt-3 first:pt-1">
            {collapsed ? (
              <div className="mx-auto mb-1.5 h-px w-6 bg-sidebar-border first:hidden" />
            ) : (
              <button
                type="button"
                onClick={() => setClosed((c) => ({ ...c, [g.key]: !c[g.key] }))}
                className="group flex w-full items-center justify-between rounded-md px-2.5 py-1 text-[11px] font-semibold tracking-[0.08em] text-sidebar-muted uppercase hover:text-sidebar-foreground"
                aria-expanded={!isClosed}
              >
                {t(`groups.${g.key}`)}
                <ChevronDown className={cn("size-3.5 opacity-0 transition-[opacity,transform] group-hover:opacity-100", isClosed && "-rotate-90 rtl:rotate-90")} />
              </button>
            )}
            {!isClosed || collapsed ? (
              <ul className="mt-0.5 flex flex-col gap-0.5">
                {g.items.map((item) => (
                  <li key={`${g.key}-${item.key}`}>
                    <NavLink
                      item={item}
                      label={t(`items.${item.key}`)}
                      active={isActivePath(pathname, item) && g.key !== "pinned"}
                      collapsed={collapsed}
                      count={item.badge && badges ? badges[item.badge] : 0}
                      urgent={!!item.badge && urgent.includes(item.badge)}
                      pinned={pinned.includes(item.key)}
                      onPin={() => togglePin(item.key)}
                      pinLabel={pinned.includes(item.key) ? t("unpin") : t("pin")}
                      externalLabel={t("opensInWindow")}
                      formatCount={fmt.integer}
                      tipSide={tipSide}
                      onNavigate={onNavigate}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}

function NavLink({
  item,
  label,
  active,
  collapsed,
  count,
  urgent,
  pinned,
  onPin,
  pinLabel,
  externalLabel,
  formatCount,
  tipSide,
  onNavigate,
}: {
  item: NavItem;
  label: string;
  active: boolean;
  collapsed: boolean;
  count: number;
  urgent: boolean;
  pinned: boolean;
  onPin: () => void;
  pinLabel: string;
  externalLabel: string;
  formatCount: (n: number) => string;
  tipSide: "left" | "right";
  onNavigate?: () => void;
}) {
  const body = (
    <Link
      href={item.href}
      target={item.external ? "_blank" : undefined}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group/link relative flex h-9 items-center gap-3 rounded-md text-[0.875rem] text-sidebar-foreground/85 outline-none transition-colors duration-150",
        "hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-primary/70",
        collapsed ? "mx-auto w-10 justify-center" : "px-2.5",
        active && "bg-sidebar-accent text-sidebar-foreground font-medium",
      )}
    >
      {active ? <span aria-hidden className="absolute inset-y-1.5 start-0 w-[3px] rounded-full bg-sidebar-primary" /> : null}
      <span className="relative">
        <Icon name={item.icon} className={cn("size-[18px] text-sidebar-muted transition-colors group-hover/link:text-sidebar-foreground", active && "text-sidebar-primary group-hover/link:text-sidebar-primary")} />
        {collapsed && count > 0 ? (
          <span className={cn("absolute -end-1 -top-1 size-2 rounded-full ring-2 ring-sidebar", urgent ? "bg-destructive" : "bg-sidebar-primary")} />
        ) : null}
      </span>
      {!collapsed ? (
        <>
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {item.external ? <ArrowUpRight aria-label={externalLabel} className="size-3.5 text-sidebar-muted opacity-0 transition-opacity group-hover/link:opacity-100 rtl:-scale-x-100" /> : null}
          {count > 0 ? (
            <span
              className={cn(
                "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums",
                urgent ? "bg-destructive text-destructive-foreground" : "bg-sidebar-border text-sidebar-foreground",
              )}
            >
              {formatCount(count)}
            </span>
          ) : null}
        </>
      ) : null}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{body}</TooltipTrigger>
        <TooltipContent side={tipSide} className="flex items-center gap-2">
          {label}
          {count > 0 ? <span className="tabular-nums opacity-70">{formatCount(count)}</span> : null}
        </TooltipContent>
      </Tooltip>
    );
  }
  return (
    <div className="group/row relative">
      {body}
      <button
        type="button"
        onClick={onPin}
        aria-label={pinLabel}
        title={pinLabel}
        className={cn(
          "absolute top-1/2 end-1.5 hidden size-6 -translate-y-1/2 place-items-center rounded text-sidebar-muted hover:bg-sidebar-border hover:text-sidebar-foreground",
          count > 0 || item.external ? "" : "group-hover/row:grid",
        )}
      >
        {pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
      </button>
    </div>
  );
}
