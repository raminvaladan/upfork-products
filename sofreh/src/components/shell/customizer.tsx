"use client";

import { Check, Copy, Monitor, Moon, Paintbrush, RotateCcw, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "@/hooks/use-theme";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { presets, tokenEntries, type PresetId } from "@/config/theme-presets";
import { oklchString } from "@/lib/color";
import { cn } from "@/lib/utils";
import { useUi, type UiPrefs } from "@/store/ui";
import { useOverlays } from "./demo-panel-store";

export function CustomizerButton() {
  const t = useTranslations("shell.customizer");
  const set = useOverlays((s) => s.set);
  return (
    <Button variant="ghost" size="icon" aria-label={t("title")} onClick={() => set({ customizer: true })}>
      <Paintbrush className="size-[18px]" />
    </Button>
  );
}

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg border bg-muted/50 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex h-8 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors",
            value === o.value ? "bg-card text-foreground shadow-xs ring-1 ring-border" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-muted-foreground">{title}</p>
      {children}
    </div>
  );
}

export function Customizer() {
  const t = useTranslations("shell.customizer");
  const tt = useTranslations("shell.theme");
  const locale = useLocale();
  const open = useOverlays((s) => s.customizer);
  const setOverlay = useOverlays((s) => s.set);
  const ui = useUi();
  const { theme, setTheme } = useTheme();
  const set = (patch: Partial<UiPrefs>) => ui.set(patch);

  const copyCss = async () => {
    const p = presets.find((x) => x.id === ui.preset) ?? presets[0];
    const block = (sel: string, entries: [string, string][]) => `${sel} {\n${entries.map(([k, v]) => `  ${k}: ${oklchString(v)};`).join("\n")}\n}`;
    const css = `${block(":root", tokenEntries(p.light))}\n\n${block(".dark", tokenEntries(p.dark))}\n:root { --radius: ${ui.radius === "0" ? "0.25rem" : `${Number(ui.radius) / 16}rem`}; }\n`;
    try {
      await navigator.clipboard.writeText(css);
      toast.success(t("copiedCss"));
    } catch {
      toast.error(t("copyCss"));
    }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => setOverlay({ customizer: o })}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-sm">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="font-display text-xl">{t("title")}</SheetTitle>
          <SheetDescription>{t("subtitle")}</SheetDescription>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1">
          <div className="space-y-6 px-5 py-5">
            <Row title={t("preset")}>
              <div className="grid grid-cols-5 gap-2">
                {presets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      set({ preset: p.id as PresetId });
                      if (p.darkOnly) setTheme("dark");
                    }}
                    aria-pressed={ui.preset === p.id}
                    title={p.name[locale as "en" | "fa"]}
                    className={cn("group flex flex-col items-center gap-1.5 rounded-lg p-1.5 text-[10px] font-medium transition-colors hover:bg-muted", ui.preset === p.id && "bg-muted")}
                  >
                    <span className={cn("relative grid size-10 place-items-center rounded-full ring-2 ring-offset-2 ring-offset-popover transition-shadow", ui.preset === p.id ? "ring-foreground" : "ring-transparent")} style={{ background: `linear-gradient(135deg, ${p.swatch} 0 55%, ${p.dark.background} 55% 100%)` }}>
                      {ui.preset === p.id ? <Check className="size-4 text-white drop-shadow" /> : null}
                    </span>
                    <span className="line-clamp-2 text-center leading-tight text-muted-foreground">{p.name[locale as "en" | "fa"]}</span>
                  </button>
                ))}
              </div>
            </Row>
            <Row title={t("mode")}>
              <Segmented
                label={t("mode")}
                value={(theme ?? "system") as "light" | "dark" | "system"}
                onChange={(v) => setTheme(v)}
                options={[
                  { value: "light", label: <><Sun className="size-3.5" />{tt("light")}</> },
                  { value: "dark", label: <><Moon className="size-3.5" />{tt("dark")}</> },
                  { value: "system", label: <><Monitor className="size-3.5" />{tt("system")}</> },
                ]}
              />
            </Row>
            <Row title={t("sidebar")}>
              <Segmented label={t("sidebar")} value={ui.sidebarStyle} onChange={(v) => set({ sidebarStyle: v })} options={[{ value: "espresso", label: t("sidebarEspresso") }, { value: "light", label: t("sidebarLight") }, { value: "inset", label: t("sidebarInset") }]} />
            </Row>
            <Row title={t("radius")}>
              <Segmented label={t("radius")} value={ui.radius} onChange={(v) => set({ radius: v })} options={(["0", "8", "14", "20"] as const).map((r) => ({ value: r, label: <span className="flex items-center gap-1.5"><span className="size-3.5 border-2 border-current" style={{ borderRadius: r === "0" ? 2 : Number(r) / 2.5 }} />{r}</span> }))} />
            </Row>
            <Row title={t("density")}>
              <Segmented label={t("density")} value={ui.density} onChange={(v) => set({ density: v })} options={[{ value: "comfortable", label: <ComfortLabel /> }, { value: "compact", label: <CompactLabel /> }]} />
            </Row>
            <Row title={t("width")}>
              <Segmented label={t("width")} value={ui.width} onChange={(v) => set({ width: v })} options={[{ value: "fluid", label: t("fluid") }, { value: "boxed", label: t("boxed") }]} />
            </Row>
            <Row title={t("font")}>
              <Segmented label={t("font")} value={ui.font} onChange={(v) => set({ font: v })} options={[{ value: "geist", label: <span style={{ fontFamily: "var(--font-geist-sans)" }}>Geist</span> }, { value: "inter", label: <span style={{ fontFamily: "Inter Variable" }}>Inter</span> }, { value: "plex", label: <span style={{ fontFamily: "IBM Plex Sans Variable" }}>Plex</span> }]} />
            </Row>
            {locale === "fa" ? (
              <Row title={t("digits")}>
                <Segmented label={t("digits")} value={ui.digits} onChange={(v) => set({ digits: v })} options={[{ value: "native", label: t("digitsNative") }, { value: "latin", label: t("digitsLatin") }]} />
              </Row>
            ) : null}
            <Row title={t("motion")}>
              <Segmented label={t("motion")} value={ui.motion} onChange={(v) => set({ motion: v })} options={[{ value: "full", label: t("motionFull") }, { value: "reduced", label: t("motionReduced") }]} />
            </Row>
          </div>
        </ScrollArea>
        <div className="grid grid-cols-2 gap-2 border-t p-4">
          <Button variant="outline" onClick={() => ui.resetLook()}>
            <RotateCcw />
            {t("reset")}
          </Button>
          <Button variant="ink" onClick={copyCss}>
            <Copy />
            {t("copyCss")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

const ComfortLabel = () => (
  <span className="flex items-center gap-1.5">
    <span className="flex flex-col gap-[3px]">
      <span className="h-px w-3.5 bg-current" />
      <span className="h-px w-3.5 bg-current" />
    </span>
    {useTranslations("common.table")("comfortable")}
  </span>
);
const CompactLabel = () => (
  <span className="flex items-center gap-1.5">
    <span className="flex flex-col gap-[1.5px]">
      <span className="h-px w-3.5 bg-current" />
      <span className="h-px w-3.5 bg-current" />
      <span className="h-px w-3.5 bg-current" />
    </span>
    {useTranslations("common.table")("compact")}
  </span>
);
