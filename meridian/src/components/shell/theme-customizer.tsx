"use client"

import { Check, Monitor, Moon, PanelLeft, PanelLeftClose, RotateCcw, Sun } from "lucide-react"
import * as React from "react"

import { SegmentedControl } from "@/components/kit/segmented-control"
import { useShell } from "@/components/shell/shell-provider"
import { useThemeCustomizer } from "@/components/theme/theme-customizer-provider"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  densities,
  fontInfo,
  fonts,
  presetInfo,
  presets,
  scaleInfo,
  scales,
  type Appearance,
  type ContentLayout,
  type Mode,
} from "@/lib/appearance"
import { cn } from "@/lib/utils"

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const id = React.useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={id} className="text-body-strong">
          {title}
        </h3>
        {hint && <span className="text-caption text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </section>
  )
}

/** A radio card (swatches, fonts, layouts). Arrow keys move between the cards of one group. */
function OptionCards<T extends string>({
  label,
  value,
  options,
  onChange,
  columns,
  render,
}: {
  label: string
  value: T
  options: readonly T[]
  onChange: (value: T) => void
  columns: 2 | 3
  render: (option: T, selected: boolean) => React.ReactNode
}) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const forward = event.key === "ArrowRight" || event.key === "ArrowDown"
    const back = event.key === "ArrowLeft" || event.key === "ArrowUp"
    if (!forward && !back) return
    event.preventDefault()
    const next = (index + (forward ? 1 : -1) + options.length) % options.length
    onChange(options[next])
    refs.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={label} className={cn("grid gap-2", columns === 2 ? "grid-cols-2" : "grid-cols-3")}>
      {options.map((option, index) => {
        const selected = option === value
        return (
          <button
            key={option}
            ref={(node) => {
              refs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option)}
            onKeyDown={(event) => onKeyDown(event, index)}
            data-value={option}
            className={cn(
              "relative flex flex-col gap-2 rounded-xl border bg-card p-2.5 text-left transition-[border-color,box-shadow] duration-(--dur-fast)",
              "hover:border-input focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none",
              selected ? "border-primary shadow-xs ring-1 ring-primary" : "border-border",
            )}
          >
            {render(option, selected)}
            {selected && (
              <span className="absolute top-2.5 right-2.5 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check aria-hidden strokeWidth={2.5} className="size-2.5" />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** A miniature of the shell: sidebar, header and content, capped (Compact) or edge to edge (Full). */
function LayoutDiagram({ layout }: { layout: ContentLayout }) {
  return (
    <span aria-hidden className="mr-5 flex h-12 gap-1 rounded-md bg-muted p-1">
      <span className="w-3 rounded-sm bg-border" />
      <span className="flex flex-1 flex-col gap-1 rounded-sm bg-card p-1">
        <span className="h-1 w-full rounded-full bg-border" />
        <span className={cn("flex flex-1 gap-1", layout === "compact" && "mx-auto w-3/5")}>
          <span className="flex-1 rounded-xs bg-primary-soft" />
          <span className="flex-1 rounded-xs bg-muted" />
        </span>
      </span>
    </span>
  )
}

const modeOptions = [
  { value: "light", label: <><Sun aria-hidden strokeWidth={1.75} />Light</> },
  { value: "dark", label: <><Moon aria-hidden strokeWidth={1.75} />Dark</> },
  { value: "system", label: <><Monitor aria-hidden strokeWidth={1.75} />System</> },
] as const satisfies readonly { value: Mode; label: React.ReactNode }[]

const densityLabels: Record<Appearance["density"], string> = { comfortable: "Comfortable", compact: "Compact" }

/**
 * The Theme Customizer (§10.5): preset, font, colour mode, content layout, scale, density and sidebar, each applied at
 * once and saved to localStorage and a cookie (phase 1's state, `useThemeCustomizer`).
 */
export function ThemeCustomizer() {
  const { isOpen, setOpen } = useShell()
  const { appearance, setAppearance, setMode, reset } = useThemeCustomizer()

  return (
    <Sheet open={isOpen("customizer")} onOpenChange={(open) => setOpen("customizer", open)}>
      <SheetContent
        side="right"
        className="w-full gap-0 bg-popover p-0 sm:max-w-90"
        data-testid="theme-customizer"
      >
        <SheetHeader className="flex-row items-center gap-3 border-b px-5 py-4 pr-12">
          <div className="flex flex-col gap-0.5">
            <SheetTitle className="text-h2">Appearance</SheetTitle>
            <SheetDescription className="text-small">Saved on this device.</SheetDescription>
          </div>
          <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground hover:text-foreground" onClick={reset}>
            <RotateCcw strokeWidth={1.75} />
            Reset
          </Button>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
          <Section title="Theme preset" hint={presetInfo[appearance.preset].label}>
            <OptionCards
              label="Theme preset"
              columns={2}
              value={appearance.preset}
              options={presets}
              onChange={(preset) => setAppearance("preset", preset)}
              render={(preset) => (
                <>
                  {/* data-preset previews the preset's own primary, soft and ring colours in place */}
                  <span data-preset={preset} aria-hidden className="flex h-8 items-center gap-1.5">
                    <span className="size-6 rounded-md bg-primary inset-shadow-highlight" />
                    {/* mr-5 leaves the top-right corner to the selected check */}
                    <span className="mr-5 h-6 flex-1 rounded-md bg-primary-soft" />
                  </span>
                  <span className="flex flex-col">
                    <span className="text-body-strong">{presetInfo[preset].label}</span>
                    <span className="text-caption font-normal text-muted-foreground">
                      {presetInfo[preset].mood.split(" — ")[1]}
                    </span>
                  </span>
                </>
              )}
            />
          </Section>

          <Section title="Font">
            <OptionCards
              label="Font"
              columns={3}
              value={appearance.font}
              options={fonts}
              onChange={(font) => setAppearance("font", font)}
              render={(font) => (
                <>
                  <span data-font={font} aria-hidden className="font-sans text-h1">
                    Aa
                  </span>
                  <span className="text-caption leading-tight">{fontInfo[font].label}</span>
                </>
              )}
            />
          </Section>

          <Section title="Color mode">
            <SegmentedControl ariaLabel="Color mode" fullWidth value={appearance.mode} options={modeOptions} onChange={setMode} />
          </Section>

          <Section title="Content layout">
            <OptionCards
              label="Content layout"
              columns={2}
              value={appearance.layout}
              options={["compact", "full"] as const}
              onChange={(layout) => setAppearance("layout", layout)}
              render={(layout) => (
                <>
                  <LayoutDiagram layout={layout} />
                  <span className="flex flex-col">
                    <span className="text-body-strong">{layout === "compact" ? "Compact" : "Full"}</span>
                    <span className="text-caption font-normal text-muted-foreground">
                      {layout === "compact" ? "Centred, 1440px" : "Edge to edge"}
                    </span>
                  </span>
                </>
              )}
            />
          </Section>

          <Section title="Scale" hint={`${scaleInfo[appearance.scale].rootPx}px base`}>
            <SegmentedControl
              ariaLabel="Scale"
              fullWidth
              value={appearance.scale}
              onChange={(scale) => setAppearance("scale", scale)}
              options={scales.map((scale) => ({
                value: scale,
                label: (
                  <>
                    {scaleInfo[scale].label}
                    <span className="text-muted-foreground">{scaleInfo[scale].rootPx}px</span>
                  </>
                ),
              }))}
            />
          </Section>

          <Section title="Density" hint={appearance.density === "compact" ? "Rows 40px · padding 16px" : "Rows 52px · padding 20px"}>
            <SegmentedControl
              ariaLabel="Density"
              fullWidth
              value={appearance.density}
              onChange={(density) => setAppearance("density", density)}
              options={densities.map((density) => ({ value: density, label: densityLabels[density] }))}
            />
          </Section>

          <Section title="Sidebar">
            <SegmentedControl
              ariaLabel="Sidebar"
              fullWidth
              value={appearance.sidebar}
              onChange={(sidebar) => setAppearance("sidebar", sidebar)}
              options={[
                { value: "expanded", label: <><PanelLeft aria-hidden strokeWidth={1.75} />Expanded</> },
                { value: "rail", label: <><PanelLeftClose aria-hidden strokeWidth={1.75} />Icon rail</> },
              ]}
            />
          </Section>
        </div>
      </SheetContent>
    </Sheet>
  )
}
