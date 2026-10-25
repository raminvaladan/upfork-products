"use client"

import { Check, Copy, Monitor, Moon, RotateCcw, Sun } from "lucide-react"
import { useState } from "react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { useShell } from "@/lib/shell-store"
import { useUi } from "@/lib/ui-store"
import { FONT_PAIRINGS, PRESETS, themeCss, type UiPrefs } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: Array<{ value: T; label: React.ReactNode }>; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-[10px] border bg-surface-sunken p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex h-8 items-center justify-center gap-1.5 rounded-[7px] text-[12.5px] font-medium transition-colors",
            value === o.value ? "bg-surface text-foreground shadow-card hairline" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <section className="space-y-2">
      <div>
        <h3 className="text-[13px] font-semibold">{label}</h3>
        {hint && <p className="text-[12px] text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

export function Customizer() {
  const open = useShell((s) => s.customizer)
  const setOpen = useShell((s) => s.setCustomizer)
  const ui = useUi()
  const set = ui.setUi
  const [copied, setCopied] = useState(false)
  const prefs: UiPrefs = { mode: ui.mode, preset: ui.preset, fonts: ui.fonts, radius: ui.radius, density: ui.density, layout: ui.layout, scale: ui.scale, map: ui.map, reduceMotion: ui.reduceMotion, dir: ui.dir }
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side={ui.dir === "rtl" ? "left" : "right"} className="w-full gap-0 p-0 sm:max-w-[380px]">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle>Customize</SheetTitle>
          <SheetDescription>Saved to this browser and applied before the first paint.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <Field label="Color mode">
            <Segmented
              label="Color mode"
              value={ui.mode}
              onChange={(mode) => set({ mode })}
              options={[
                { value: "light", label: <><Sun className="size-3.5" /> Light</> },
                { value: "dark", label: <><Moon className="size-3.5" /> Night Ops</> },
                { value: "system", label: <><Monitor className="size-3.5" /> System</> },
              ]}
            />
          </Field>
          <Field label="Preset" hint="The signal colour for live states, primary actions and focus.">
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Preset">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={ui.preset === p.id}
                  onClick={() => set({ preset: p.id })}
                  className={cn("group flex flex-col items-center gap-1.5 rounded-[10px] border p-2 text-[11.5px] transition-colors hover:border-border-strong", ui.preset === p.id && "border-signal-ink bg-accent")}
                >
                  <span className="relative flex size-7 items-center justify-center rounded-full" style={{ background: p.swatch }}>
                    {ui.preset === p.id && <Check className="size-3.5" style={{ color: p.light.onSignal }} strokeWidth={3} />}
                  </span>
                  {p.label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Typeface" hint="Other pairings load only when you pick them.">
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Typeface">
              {(Object.keys(FONT_PAIRINGS) as Array<keyof typeof FONT_PAIRINGS>).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={ui.fonts === k}
                  onClick={() => set({ fonts: k })}
                  className={cn("rounded-[10px] border px-3 py-2 text-start transition-colors hover:border-border-strong", ui.fonts === k && "border-signal-ink bg-accent")}
                >
                  <span className="block text-[13px] font-semibold">{FONT_PAIRINGS[k].label}</span>
                  <span className="block truncate text-[11.5px] text-muted-foreground">
                    {FONT_PAIRINGS[k].display ?? FONT_PAIRINGS[k].sans} · {FONT_PAIRINGS[k].mono}
                  </span>
                </button>
              ))}
            </div>
          </Field>
          <Field label="Radius">
            <Segmented label="Radius" value={ui.radius} onChange={(radius) => set({ radius })} options={[{ value: "none", label: "None" }, { value: "sm", label: "Small" }, { value: "md", label: "Medium" }, { value: "lg", label: "Large" }]} />
          </Field>
          <Field label="Density" hint="Compact shrinks table rows from 52 to 40 px.">
            <Segmented label="Density" value={ui.density} onChange={(density) => set({ density })} options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
          </Field>
          <Field label="Content layout">
            <Segmented label="Content layout" value={ui.layout} onChange={(layout) => set({ layout })} options={[{ value: "full", label: "Full width" }, { value: "centered", label: "Centered" }]} />
          </Field>
          <Field label="Scale">
            <Segmented label="Scale" value={ui.scale} onChange={(scale) => set({ scale })} options={[{ value: "90", label: "90%" }, { value: "100", label: "100%" }, { value: "110", label: "110%" }]} />
          </Field>
          <Field label="Map style">
            <Segmented label="Map style" value={ui.map} onChange={(map) => set({ map })} options={[{ value: "auto", label: "Theme" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }, { value: "muted", label: "Muted" }]} />
          </Field>
          <Field label="Direction" hint="Mirrors the layout for right-to-left languages.">
            <Segmented label="Direction" value={ui.dir} onChange={(dir) => set({ dir })} options={[{ value: "ltr", label: "Left to right" }, { value: "rtl", label: "Right to left" }]} />
          </Field>
          <label className="flex items-center justify-between gap-3 rounded-[10px] border p-3">
            <span>
              <span className="block text-[13px] font-semibold">Reduce motion</span>
              <span className="block text-[12px] text-muted-foreground">No pulses or gliding; markers jump every 5 s.</span>
            </span>
            <Switch checked={ui.reduceMotion} onCheckedChange={(reduceMotion) => set({ reduceMotion })} />
          </label>
        </div>
        <div className="flex gap-2 border-t px-5 py-4">
          <Button variant="outline" className="flex-1" onClick={() => ui.resetUi()}>
            <RotateCcw /> Reset
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              navigator.clipboard?.writeText(themeCss(prefs))
              setCopied(true)
              toast.success("Theme CSS copied", { description: "Paste it into app/globals.css to keep this look." })
              setTimeout(() => setCopied(false), 1200)
            }}
          >
            {copied ? <Check /> : <Copy />} Copy theme CSS
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
