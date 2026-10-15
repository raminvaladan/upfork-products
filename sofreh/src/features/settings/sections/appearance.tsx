"use client";

import { Check, Monitor, Moon, Paintbrush, Star, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { LogoMark } from "@/components/brand/logo";
import { useOverlays } from "@/components/shell/demo-panel-store";
import { DishPhoto } from "@/components/media/dish-image";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { presets, type PresetId } from "@/config/theme-presets";
import { useFormat, useL } from "@/hooks/use-format";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import type { Settings } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useUi } from "@/store/ui";
import { Field, SaveBar, SettingsCard, useDraft } from "../kit";
import { CoverPicker } from "./store";

const KEYS = ["guestMenu"] as const;
export const ACCENTS = { saffron: "#E39A2F", pomegranate: "#C23B4E", pistachio: "#79A040", turquoise: "#1E97A5", plum: "#8656A0" } as const;
const SAMPLE = ["saffron-joojeh", "margherita", "fresh-lemonade"];

export function AppearanceSection() {
  const t = useTranslations("settings.appearance");
  const tt = useTranslations("shell.theme");
  const tc = useTranslations("shell.customizer");
  const tb = useTranslations("common.table");
  const locale = useLocale() as "en" | "fa";
  const ui = useUi();
  const { theme, setTheme } = useTheme();
  const openOverlay = useOverlays((s) => s.set);
  const { draft, set, dirty, reset } = useDraft(KEYS);
  const g = draft.guestMenu;

  return (
    <>
      <SettingsCard
        title={t("look")}
        description={t("lookHint")}
        actions={
          <Button variant="outline" size="sm" onClick={() => openOverlay({ customizer: true })}>
            <Paintbrush />
            {t("openCustomizer")}
          </Button>
        }
      >
        <Field label={tc("preset")}>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  ui.set({ preset: p.id as PresetId });
                  if (p.darkOnly) setTheme("dark");
                }}
                aria-pressed={ui.preset === p.id}
                className={cn("flex w-24 flex-col items-center gap-1.5 rounded-xl border p-2 text-[11px] font-medium transition-colors hover:bg-muted", ui.preset === p.id && "border-foreground/40 bg-muted")}
              >
                <span className="grid size-10 place-items-center rounded-full" style={{ background: `linear-gradient(135deg, ${p.swatch} 0 55%, ${p.dark.background} 55% 100%)` }}>
                  {ui.preset === p.id ? <Check className="size-4 text-white drop-shadow" /> : null}
                </span>
                <span className="line-clamp-1 text-center">{p.name[locale]}</span>
              </button>
            ))}
          </div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={tc("mode")}>
            <Segmented
              label={tc("mode")}
              value={(theme ?? "system") as "light" | "dark" | "system"}
              onChange={(v) => setTheme(v)}
              options={[
                { value: "light", label: tt("light"), icon: <Sun className="size-3.5" /> },
                { value: "dark", label: tt("dark"), icon: <Moon className="size-3.5" /> },
                { value: "system", label: tt("system"), icon: <Monitor className="size-3.5" /> },
              ]}
            />
          </Field>
          <Field label={tc("density")}>
            <Segmented label={tc("density")} value={ui.density} onChange={(v) => ui.set({ density: v })} options={[{ value: "comfortable", label: tb("comfortable") }, { value: "compact", label: tb("compact") }]} />
          </Field>
          <Field label={tc("sidebar")}>
            <Segmented label={tc("sidebar")} value={ui.sidebarStyle} onChange={(v) => ui.set({ sidebarStyle: v })} options={[{ value: "espresso", label: tc("sidebarEspresso") }, { value: "light", label: tc("sidebarLight") }, { value: "inset", label: tc("sidebarInset") }]} />
          </Field>
          <Field label={tc("radius")}>
            <Segmented label={tc("radius")} value={ui.radius} onChange={(v) => ui.set({ radius: v })} options={(["0", "8", "14", "20"] as const).map((r) => ({ value: r, label: r }))} />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard title={t("guestMenu")} description={t("guestMenuHint")}>
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="space-y-5">
            <Field label={t("cover")}>
              <div className="relative h-32 overflow-hidden rounded-2xl border">
                <DishPhoto itemId={g.cover} className="absolute inset-0 size-full object-cover" sizes="480px" />
                <CoverPicker value={g.cover} onChange={(cover) => set("guestMenu", { ...g, cover })} />
              </div>
            </Field>
            <Field label={t("accent")}>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("accent")}>
                {(Object.keys(ACCENTS) as (keyof typeof ACCENTS)[]).map((a) => (
                  <button
                    key={a}
                    type="button"
                    role="radio"
                    aria-checked={g.accent === a}
                    onClick={() => set("guestMenu", { ...g, accent: a })}
                    className={cn("flex items-center gap-2 rounded-full border py-1 ps-1 pe-3 text-sm transition-colors hover:bg-muted", g.accent === a && "border-foreground/50 bg-muted")}
                  >
                    <span className="grid size-7 place-items-center rounded-full" style={{ backgroundColor: ACCENTS[a] }}>
                      {g.accent === a ? <Check className="size-3.5 text-white" /> : null}
                    </span>
                    {t(`accents.${a}`)}
                  </button>
                ))}
              </div>
            </Field>
          </div>
          <Field label={t("phonePreview")}>
            <PhonePreview menu={g} />
          </Field>
        </div>
      </SettingsCard>
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => draft} />
    </>
  );
}

/** A small phone showing the guest menu's first screen with the chosen cover and accent. */
function PhonePreview({ menu }: { menu: Settings["guestMenu"] }) {
  const t = useTranslations("settings.appearance");
  const l = useL();
  const fmt = useFormat();
  const store = useDb((d) => d.settings.storeName);
  const items = useDb((d) => d.items);
  const categories = useDb((d) => d.categories);
  const accent = ACCENTS[menu.accent as keyof typeof ACCENTS] ?? ACCENTS.saffron;
  const cats = Object.values(categories).slice(0, 4);
  return (
    <div className="mx-auto w-[15.5rem] rounded-[2.2rem] border-[7px] border-[#1B1612] bg-[#1B1612] shadow-2xl">
      <div className="relative overflow-hidden rounded-[1.7rem] bg-background">
        <div className="relative h-36">
          <DishPhoto itemId={menu.cover} className="absolute inset-0 size-full object-cover" sizes="250px" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
          <span className="absolute start-1/2 top-2 h-4 w-20 -translate-x-1/2 rounded-full bg-black/80 rtl:translate-x-1/2" />
          <div className="absolute inset-x-3 bottom-3 text-white">
            <span className="flex items-center gap-1.5">
              <LogoMark size={22} />
              <span className="font-display text-sm font-semibold">{l.t(store)}</span>
            </span>
            <span className="mt-1.5 flex items-center gap-1.5 text-[10px]">
              <span className="rounded-full px-1.5 py-0.5 font-semibold" style={{ backgroundColor: accent }}>
                {t("table", { code: "T-04" })}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                {t("open")}
              </span>
              <span className="inline-flex items-center gap-0.5">
                <Star className="size-2.5 fill-current" />
                {fmt.number(4.7)}
              </span>
            </span>
          </div>
        </div>
        <div className="flex gap-1 overflow-hidden px-2.5 py-2">
          {cats.map((c, i) => (
            <span key={c.id} className="shrink-0 rounded-full px-2 py-1 text-[10px] font-medium" style={i === 0 ? { backgroundColor: accent, color: "white" } : { backgroundColor: "var(--muted)" }}>
              {l.t(c.name)}
            </span>
          ))}
        </div>
        <ul className="space-y-1.5 px-2.5 pb-3">
          {SAMPLE.map((id) =>
            items[id] ? (
              <li key={id} className="flex items-center gap-2 rounded-xl border bg-card p-1.5">
                <DishPhoto itemId={id} className="size-11 shrink-0 rounded-lg object-cover" sizes="60px" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-semibold">{l.t(items[id].name)}</span>
                  <span className="block text-[10px] font-semibold tabular-nums" style={{ color: accent }}>
                    {fmt.money(items[id].price.amount)}
                  </span>
                </span>
                <span className="grid size-6 place-items-center rounded-full text-sm font-bold text-white" style={{ backgroundColor: accent }}>
                  +
                </span>
              </li>
            ) : null,
          )}
        </ul>
        <div className="mx-2.5 mb-3 rounded-xl py-2 text-center text-[11px] font-semibold text-white" style={{ backgroundColor: accent }}>
          {t("viewMenu")}
        </div>
      </div>
    </div>
  );
}
