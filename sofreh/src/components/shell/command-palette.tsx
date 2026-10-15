"use client";

import { Command as Cmdk } from "cmdk";
import { ArrowRight, BookOpen, CalendarPlus, ChefHat, CornerDownLeft, Languages, Moon, ReceiptText, RotateCcw, Search, Store } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "@/hooks/use-theme";
import { useMemo, useState, type ReactNode } from "react";
import { DishImage } from "@/components/media/dish-image";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Icon } from "@/components/icons/icon";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { allNavItems } from "@/config/nav";
import { useFormat, useL } from "@/hooks/use-format";
import { usePathname, useRouter } from "@/i18n/navigation";
import { rank } from "@/lib/search";
import { cn } from "@/lib/utils";
import { resetDemo } from "@/store/db";
import { useDb, useReady } from "@/store/hooks";
import { activeOrders } from "@/store/selectors";
import { useUi } from "@/store/ui";
import { useOverlays } from "./demo-panel-store";

type Mode = "all" | "actions" | "orders" | "guests" | "pages";
const prefixes: Record<string, Mode> = { ">": "actions", "#": "orders", "@": "guests", "/": "pages" };

export function SearchTrigger({ className }: { className?: string }) {
  const t = useTranslations("shell");
  const set = useOverlays((s) => s.set);
  return (
    <button
      type="button"
      onClick={() => set({ palette: true })}
      className={cn(
        "group flex h-9 w-full items-center gap-2.5 rounded-full border bg-card px-3.5 text-sm text-muted-foreground shadow-xs transition-colors hover:border-input hover:text-foreground",
        className,
      )}
    >
      <Search className="size-4" />
      <span className="flex-1 truncate text-start">{t("searchPlaceholder")}</span>
      <Kbd className="hidden sm:inline-flex">⌘K</Kbd>
    </button>
  );
}

export function CommandPalette() {
  const t = useTranslations("shell.palette");
  const tn = useTranslations("nav.items");
  const tg = useTranslations("nav.groups");
  const locale = useLocale();
  const l = useL();
  const fmt = useFormat();
  const router = useRouter();
  const pathname = usePathname();
  const { setTheme, resolvedTheme } = useTheme();
  const open = useOverlays((s) => s.palette);
  const setOverlay = useOverlays((s) => s.set);
  const { recent, pushRecent } = useUi();
  const ready = useReady();
  const items = useDb((d) => d.items);
  const customers = useDb((d) => d.customers);
  const staff = useDb((d) => d.staff);
  const ordersMap = useDb((d) => d.orders);
  const roles = useDb((d) => d.roles);
  const [raw, setRaw] = useState("");

  const mode: Mode = prefixes[raw[0]] ?? "all";
  const q = mode === "all" ? raw : raw.slice(1);

  const close = () => {
    setOverlay({ palette: false });
    setRaw("");
  };
  const go = (href: string, label: string) => {
    pushRecent({ href, label });
    close();
    router.push(href);
  };

  const pages = useMemo(() => allNavItems.map((i) => ({ ...i, label: tn(i.key) })), [tn]);
  const actions = useMemo(
    () => [
      { id: "pos", icon: <Store />, label: t("openPos"), run: () => window.open(`/${locale}/pos`, "_blank") },
      { id: "kds", icon: <ChefHat />, label: t("openKds"), run: () => window.open(`/${locale}/kds`, "_blank") },
      { id: "rsv", icon: <CalendarPlus />, label: t("newReservation"), run: () => router.push("/reservations?new=1") },
      { id: "theme", icon: <Moon />, label: t("toggleTheme"), run: () => setTheme(resolvedTheme === "dark" ? "light" : "dark") },
      { id: "lang", icon: <Languages />, label: t("switchLanguage"), run: () => router.replace(pathname, { locale: locale === "fa" ? "en" : "fa" }) },
      { id: "reset", icon: <RotateCcw />, label: t("resetDemo"), run: () => resetDemo() },
      { id: "docs", icon: <BookOpen />, label: t("docs"), run: () => router.push("/design-system") },
    ],
    [t, locale, router, pathname, setTheme, resolvedTheme],
  );

  const results = useMemo(() => {
    if (!ready) return null;
    const show = (m: Mode) => mode === "all" || mode === m;
    const dishes = show("all") && mode === "all" ? rank(Object.values(items).filter((i) => i.active), q, (i) => `${i.name.en} ${i.name.fa} ${i.sku}`, q ? 6 : 4) : [];
    const orderList = Object.values(ordersMap);
    const ordersFound = show("orders")
      ? q
        ? rank(orderList.filter((o) => o.id.startsWith("o-t") || o.id.includes("_") || o.id === "o-qr-live" || mode === "orders"), q, (o) => `#${o.number} ${o.guestName ?? ""} ${(o.customerId && customers[o.customerId]?.name) || ""} ${(o.tableIds ?? []).join(" ")}`, 6)
        : activeOrders({ orders: ordersMap } as never).slice(-5).reverse()
      : [];
    const guests = show("guests") ? rank(Object.values(customers), q, (c) => `${c.name} ${c.nameFa} ${c.phone}`, q ? 6 : 3) : [];
    const people = mode === "all" && q ? rank(Object.values(staff), q, (s) => `${s.name} ${s.nameFa}`, 3) : [];
    const pageList = show("pages") ? rank(pages, q, (p) => `${p.label} ${tn(p.key)} ${p.href}`, mode === "pages" ? 20 : q ? 6 : 6) : [];
    const acts = show("actions") ? rank(actions, q, (a) => a.label, 8) : [];
    return { dishes, orders: ordersFound, guests, people, pages: pageList, actions: acts };
  }, [ready, mode, q, items, ordersMap, customers, staff, pages, actions, tn]);

  const empty = results && !Object.values(results).some((r) => r.length) && !(mode === "all" && !q && recent.length);

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? setOverlay({ palette: true }) : close())}>
      <DialogContent showCloseButton={false} className="top-[12vh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-[640px]">
        <DialogTitle className="sr-only">{t("goTo")}</DialogTitle>
        <DialogDescription className="sr-only">{t("placeholder")}</DialogDescription>
        <Cmdk shouldFilter={false} loop className="flex max-h-[min(70vh,560px)] flex-col">
          <div className="flex items-center gap-3 border-b px-4">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <Cmdk.Input value={raw} onValueChange={setRaw} placeholder={t("placeholder")} className="h-14 flex-1 bg-transparent text-[0.95rem] outline-none placeholder:text-muted-foreground" />
            {mode !== "all" ? <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">{t(mode === "pages" ? "goTo" : mode)}</span> : null}
          </div>
          <Cmdk.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:uppercase">
            {empty ? <p className="py-12 text-center text-sm text-muted-foreground">{t("empty")}</p> : null}
            {mode === "all" && !q && recent.length ? (
              <Cmdk.Group heading={t("recent")}>
                {recent.map((r) => (
                  <Row key={r.href} value={`recent-${r.href}`} onSelect={() => go(r.href, r.label)} icon={<ArrowRight className="rtl:-scale-x-100" />}>
                    {r.label}
                  </Row>
                ))}
              </Cmdk.Group>
            ) : null}
            {results?.pages.length ? (
              <Cmdk.Group heading={t("goTo")}>
                {results.pages.map((p) => (
                  <Row key={p.key} value={`page-${p.key}`} onSelect={() => (p.external ? (window.open(`/${locale}${p.href}`, "_blank"), close()) : go(p.href, p.label))} icon={<Icon name={p.icon} />}>
                    {p.label}
                  </Row>
                ))}
              </Cmdk.Group>
            ) : null}
            {results?.dishes.length ? (
              <Cmdk.Group heading={t("dishes")}>
                {results.dishes.map((i) => (
                  <Row key={i.id} value={`dish-${i.id}`} onSelect={() => go(`/menu/items/${i.id}`, l.t(i.name))} icon={<DishImage itemId={i.id} size={30} />}>
                    <span className="flex-1 truncate">{l.t(i.name)}</span>
                    {i.availability.status === "86" ? <span className="rounded-full bg-chip-danger px-1.5 text-[10px] font-semibold text-chip-danger-foreground">{t("soldOut")}</span> : null}
                    <span className="text-xs text-muted-foreground tabular-nums">{fmt.money(i.price.amount)}</span>
                  </Row>
                ))}
              </Cmdk.Group>
            ) : null}
            {results?.orders.length ? (
              <Cmdk.Group heading={t("orders")}>
                {results.orders.map((o) => (
                  <Row key={o.id} value={`order-${o.id}`} onSelect={() => go(`/orders/${o.id}`, `#${o.number}`)} icon={<ReceiptText />}>
                    <span className="font-mono text-xs">#{fmt.digits(o.number)}</span>
                    <span className="flex-1 truncate text-muted-foreground">{o.tableIds?.map((id) => id.toUpperCase()).join(" + ") || o.guestName || (o.customerId ? l.name(customers[o.customerId]) : "")}</span>
                    <span className="text-xs tabular-nums">{fmt.money(o.totals.total)}</span>
                  </Row>
                ))}
              </Cmdk.Group>
            ) : null}
            {results?.guests.length ? (
              <Cmdk.Group heading={t("guests")}>
                {results.guests.map((c) => (
                  <Row key={c.id} value={`guest-${c.id}`} onSelect={() => go(`/customers/${c.id}`, l.name(c))} icon={<PersonAvatar name={c.name} seed={c.id} size="xs" />}>
                    <span className="flex-1 truncate">{l.name(c)}</span>
                    <span className="text-xs text-muted-foreground" dir="ltr">{c.phone}</span>
                  </Row>
                ))}
              </Cmdk.Group>
            ) : null}
            {results?.people.length ? (
              <Cmdk.Group heading={t("staff")}>
                {results.people.map((s) => (
                  <Row key={s.id} value={`staff-${s.id}`} onSelect={() => go(`/team/staff/${s.id}`, l.name(s))} icon={<PersonAvatar name={s.name} seed={s.id} size="xs" />}>
                    <span className="flex-1 truncate">{l.name(s)}</span>
                    <span className="text-xs text-muted-foreground">{l.t(roles[s.roleId]?.name)}</span>
                  </Row>
                ))}
              </Cmdk.Group>
            ) : null}
            {results?.actions.length ? (
              <Cmdk.Group heading={t("actions")}>
                {results.actions.map((a) => (
                  <Row
                    key={a.id}
                    value={`action-${a.id}`}
                    onSelect={() => {
                      close();
                      a.run();
                    }}
                    icon={a.icon}
                  >
                    {a.label}
                  </Row>
                ))}
              </Cmdk.Group>
            ) : null}
          </Cmdk.List>
          <div className="flex items-center gap-4 border-t bg-muted/40 px-4 py-2.5 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5"><Kbd>↑</Kbd><Kbd>↓</Kbd>{t("navigate")}</span>
            <span className="flex items-center gap-1.5"><Kbd><CornerDownLeft className="size-3" /></Kbd>{t("select")}</span>
            <span className="flex items-center gap-1.5"><Kbd>Esc</Kbd>{t("close")}</span>
            <span className="ms-auto hidden sm:block">{tg("pages")}: /  ·  #  ·  @  ·  &gt;</span>
          </div>
        </Cmdk>
      </DialogContent>
    </Dialog>
  );
}

function Row({ value, onSelect, icon, children }: { value: string; onSelect: () => void; icon: ReactNode; children: ReactNode }) {
  return (
    <Cmdk.Item
      value={value}
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm outline-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground [&_svg]:size-4 [&_svg]:text-muted-foreground"
    >
      <span className="grid size-7 shrink-0 place-items-center">{icon}</span>
      {children}
    </Cmdk.Item>
  );
}
