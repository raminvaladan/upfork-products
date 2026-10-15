"use client";

import { Beaker, ChefHat, Expand, Languages, ListOrdered, LockKeyhole, Moon, MoreVertical, Printer, Shrink, Tv, Wallet } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useDemoPanel } from "@/components/shell/demo-panel-store";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { site } from "@/config/site";
import { useL } from "@/hooks/use-format";
import { useTheme } from "@/hooks/use-theme";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { logDrawerOpen } from "@/store/actions/pos";
import { commit, getDb, simNow } from "@/store/db";
import { registerOrders } from "../selectors";
import { usePosUi } from "../state";
import { useOperator, useRegisterId } from "../use-pos";

/** Register chores: cash drawer, reprints, recent orders, the shift, screens, language and theme. */
export function MoreMenu() {
  const t = useTranslations("pos.more");
  const tt = useTranslations("pos.topbar");
  const locale = useLocale();
  const l = useL();
  const router = useRouter();
  const pathname = usePathname();
  const registerId = useRegisterId();
  const op = useOperator();
  const set = usePosUi((s) => s.set);
  const { resolvedTheme, setTheme } = useTheme();
  const openDemo = useDemoPanel((s) => s.setOpen);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const drawer = () => {
    if (!op.special("open_cash_drawer")) {
      toast.error(t("drawerDenied"));
      return;
    }
    const register = getDb().registers[registerId];
    commit((d) => logDrawerOpen(d, op.staff?.id ?? "st-sara", register?.name.en ?? registerId), { label: "pos.drawer" });
    toast.success(t("drawerOpened"), { description: l.t(register?.name) });
  };

  const reprintLast = () => {
    const db = getDb();
    const o = registerOrders(db.orders, registerId, simNow(), 200).find((x) => x.paymentIds.length);
    if (!o) {
      toast(t("noLast"));
      return;
    }
    set({ print: { kind: "receipt", orderId: o.id, reprint: true } });
  };

  const screen = (path: string, name: string) => window.open(`/${locale}${path}`, name, "popup,width=1280,height=800");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-xl" className="rounded-full" aria-label={tt("more")}>
          <MoreVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 [&_[role=menuitem]]:min-h-11 [&_[role=menuitemcheckbox]]:min-h-11 [&_[role=menuitemradio]]:min-h-10">
        <DropdownMenuItem onSelect={drawer} disabled={!op.special("open_cash_drawer")}>
          <Wallet />
          {t("openDrawer")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={reprintLast}>
          <Printer />
          {t("reprintLast")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => set({ panel: "recent" })}>
          <ListOrdered />
          {t("recent")}
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/finance/shifts">
            <LockKeyhole />
            {t("closeShift")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => screen("/display/customer", "sofreh-customer-display")}>
          <Tv />
          {t("customerDisplay")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => screen("/kds", "sofreh-kds")}>
          <ChefHat />
          {t("kitchenDisplay")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => (full ? void document.exitFullscreen() : void document.documentElement.requestFullscreen?.().catch(() => undefined))}>
          {full ? <Shrink /> : <Expand />}
          {full ? t("exitFullscreen") : t("fullscreen")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="min-h-11 gap-2">
            <Languages className="size-4 text-muted-foreground" />
            {t("language")}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuLabel className="text-xs text-muted-foreground">{t("language")}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={locale} onValueChange={(v) => router.replace(`${pathname}${window.location.search}`, { locale: v as "en" | "fa" })}>
              <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="fa" className="font-[Vazirmatn_Variable]">
                فارسی
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuCheckboxItem checked={resolvedTheme === "dark"} onCheckedChange={(v) => setTheme(v ? "dark" : "light")}>
          <Moon className="size-4 text-muted-foreground" />
          {t("dark")}
        </DropdownMenuCheckboxItem>
        {site.demo.enabled ? (
          <DropdownMenuItem onSelect={() => openDemo(true)}>
            <Beaker />
            {t("demo")}
            <DropdownMenuShortcut>⇧D</DropdownMenuShortcut>
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
