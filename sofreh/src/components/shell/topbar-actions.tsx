"use client";

import { Check, Keyboard, Lock, LogOut, Moon, Plus, ShoppingBag, Sun, UserRound, UsersRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "@/hooks/use-theme";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Icon } from "@/components/icons/icon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { quickCreate } from "@/config/nav";
import { site } from "@/config/site";
import { useL } from "@/hooks/use-format";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDb, useReady } from "@/store/hooks";
import { currentStaff } from "@/store/selectors";
import { useUi } from "@/store/ui";
import { useOverlays } from "./demo-panel-store";

export function QuickCreate() {
  const t = useTranslations("shell.quick");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="default" className="rounded-full" aria-label={t("title")}>
          <Plus className="size-[18px]" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="text-xs text-muted-foreground">{t("title")}</DropdownMenuLabel>
        {quickCreate.map((q) => (
          <DropdownMenuItem key={q.key} asChild>
            <Link href={q.href} target={q.key === "newOrder" ? "_blank" : undefined}>
              <Icon name={q.icon} className="size-4 text-muted-foreground" />
              {t(q.key)}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function LanguageSwitch({ className }: { className?: string }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("shell.language");
  const go = (next: "en" | "fa") => {
    if (next === locale) return;
    router.replace(`${pathname}${window.location.search}`, { locale: next });
  };
  return (
    <div role="radiogroup" aria-label={t("label")} className={cn("flex h-8 items-center rounded-full border bg-card p-0.5 text-xs font-semibold", className)}>
      {(["en", "fa"] as const).map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={locale === l}
          onClick={() => go(l)}
          lang={l}
          className={cn("h-full rounded-full px-2.5 transition-colors", locale === l ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground", l === "fa" && "font-[Vazirmatn_Variable]")}
        >
          {l === "en" ? "EN" : "فا"}
        </button>
      ))}
    </div>
  );
}

export function ThemeToggle() {
  const t = useTranslations("shell.theme");
  const { resolvedTheme, setTheme } = useTheme();
  const preset = useUi((s) => s.preset);
  const dark = resolvedTheme === "dark";
  return (
    <Button variant="ghost" size="icon" aria-label={t("toggle")} disabled={preset === "midnight"} onClick={() => setTheme(dark ? "light" : "dark")}>
      <Sun className="size-[18px] scale-100 rotate-0 transition-transform duration-300 dark:scale-0 dark:-rotate-90" />
      <Moon className="absolute size-[18px] scale-0 rotate-90 transition-transform duration-300 dark:scale-100 dark:rotate-0" />
    </Button>
  );
}

export function UserMenu() {
  const t = useTranslations("shell.user");
  const l = useL();
  const ready = useReady();
  const me = useDb((d) => (d.staff ? currentStaff(d) : undefined));
  const roles = useDb((d) => d.roles);
  const { viewAs, set } = useUi();
  const setOverlay = useOverlays((s) => s.set);
  if (!ready || !me) return <span className="size-9 rounded-full bg-muted" aria-hidden />;
  const myRole = roles[me.roleId];
  const shownRole = viewAs ? roles[viewAs] : myRole;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="relative rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40" aria-label={l.name(me)}>
          <PersonAvatar name={me.name} seed={me.id} size="md" />
          {viewAs ? <span className="absolute -end-0.5 -bottom-0.5 grid size-4 place-items-center rounded-full bg-plum text-plum-foreground ring-2 ring-background"><UsersRound className="size-2.5" /></span> : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="flex items-center gap-3 px-2 py-2.5">
          <PersonAvatar name={me.name} seed={me.id} size="lg" />
          <div className="min-w-0">
            <p className="truncate font-medium">{l.name(me)}</p>
            <p className="truncate text-xs text-muted-foreground">{viewAs ? t("viewingAs", { role: l.t(shownRole?.name) }) : l.t(myRole?.name)}</p>
          </div>
        </div>
        <DropdownMenuSeparator />
        {site.demo.enabled ? (
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <UsersRound className="size-4 text-muted-foreground" />
              {t("viewAs")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-60">
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t("viewAsHint")}</DropdownMenuLabel>
              {Object.values(roles).map((r) => {
                const active = (viewAs ?? me.roleId) === r.id;
                return (
                  <DropdownMenuItem key={r.id} onSelect={() => set({ viewAs: r.id === me.roleId ? null : r.id })}>
                    <span className="size-2.5 rounded-full" style={{ background: r.color }} />
                    <span className="flex-1">{l.t(r.name)}</span>
                    {active ? <Check className="size-4 text-primary-ink" /> : null}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href={`/team/staff/${me.id}`}>
            <UserRound className="size-4 text-muted-foreground" />
            {t("profile")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/lock">
            <Lock className="size-4 text-muted-foreground" />
            {t("lock")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setOverlay({ shortcuts: true })}>
          <Keyboard className="size-4 text-muted-foreground" />
          {t("shortcuts")}
        </DropdownMenuItem>
        {site.demo.enabled ? (
          <DropdownMenuItem asChild>
            <a href={site.purchaseUrl} target="_blank" rel="noreferrer">
              <ShoppingBag className="size-4 text-primary-ink" />
              {t("getTemplate")}
            </a>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/login">
            <LogOut className="size-4 text-muted-foreground" />
            {t("signOut")}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
