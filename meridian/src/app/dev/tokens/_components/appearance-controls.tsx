"use client"

import { Eye, EyeOff, Monitor, Moon, Sun } from "lucide-react"

import { usePrivacy } from "@/components/theme/privacy-provider"
import { useThemeCustomizer } from "@/components/theme/theme-customizer-provider"
import { fontInfo, fonts, presetInfo, presets, scaleInfo, scales } from "@/lib/appearance"

import { Segmented } from "./segmented"

/**
 * The customizer's state, switchable from the token page. The real Theme Customizer sheet is part of the shell
 * (§10.5, phase 2); this is the minimal control the tokens need.
 */
export function AppearanceControls() {
  const { appearance, setAppearance, setMode, reset } = useThemeCustomizer()
  const { hidden, setHidden } = usePrivacy()

  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-4" data-testid="appearance-controls">
      <Segmented
        label="Color mode"
        value={appearance.mode}
        onChange={setMode}
        options={[
          { value: "light", label: <><Sun aria-hidden className="size-3.5" strokeWidth={1.75} />Light</> },
          { value: "dark", label: <><Moon aria-hidden className="size-3.5" strokeWidth={1.75} />Dark</> },
          { value: "system", label: <><Monitor aria-hidden className="size-3.5" strokeWidth={1.75} />System</> },
        ]}
      />
      <Segmented
        label="Theme preset"
        value={appearance.preset}
        onChange={(preset) => setAppearance("preset", preset)}
        options={presets.map((preset) => ({
          value: preset,
          title: presetInfo[preset].mood,
          label: (
            <>
              {/* data-preset previews the preset's own primary inside the swatch */}
              <span data-preset={preset} aria-hidden className="size-3 rounded-full bg-primary ring-1 ring-border" />
              {/* swatch only on phones; the name stays for screen readers */}
              <span className="max-sm:sr-only">{presetInfo[preset].label}</span>
            </>
          ),
        }))}
      />
      <Segmented
        label="Font"
        value={appearance.font}
        onChange={(font) => setAppearance("font", font)}
        options={fonts.map((font) => ({ value: font, label: fontInfo[font].label }))}
      />
      <Segmented
        label="Scale"
        value={appearance.scale}
        onChange={(scale) => setAppearance("scale", scale)}
        options={scales.map((scale) => ({
          value: scale,
          label: scaleInfo[scale].label,
          title: `${scaleInfo[scale].rootPx}px root`,
        }))}
      />
      <Segmented
        label="Density"
        value={appearance.density}
        onChange={(density) => setAppearance("density", density)}
        options={[
          { value: "comfortable", label: "Comfortable" },
          { value: "compact", label: "Compact" },
        ]}
      />
      <Segmented
        label="Content layout"
        value={appearance.layout}
        onChange={(layout) => setAppearance("layout", layout)}
        options={[
          { value: "compact", label: "Compact" },
          { value: "full", label: "Full" },
        ]}
      />
      <Segmented
        label="Sidebar"
        value={appearance.sidebar}
        onChange={(sidebar) => setAppearance("sidebar", sidebar)}
        options={[
          { value: "expanded", label: "Expanded" },
          { value: "rail", label: "Icon rail" },
        ]}
      />
      <Segmented
        label="Privacy"
        value={hidden ? "on" : "off"}
        onChange={(value) => setHidden(value === "on")}
        options={[
          { value: "off", label: <><Eye aria-hidden className="size-3.5" strokeWidth={1.75} />Shown</> },
          { value: "on", label: <><EyeOff aria-hidden className="size-3.5" strokeWidth={1.75} />Hidden</> },
        ]}
      />
      <button
        type="button"
        onClick={reset}
        className="h-7 rounded-md px-2.5 text-caption text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        Reset
      </button>
    </div>
  )
}
