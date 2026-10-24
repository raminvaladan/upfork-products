"use client"

import * as React from "react"
import { Command as CommandPrimitive } from "cmdk"
import { ChevronsUpDownIcon, SearchIcon, Settings2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandList } from "@/components/ui/command"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { Tip } from "./bits"
import { hourLabel } from "./format"
import { useCalendar } from "./store"
import type { Settings } from "./types"
import { allTimeZones, cityOf, offsetLabel } from "./tz"

function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <ToggleGroup value={[value]} onValueChange={(v) => v[0] && onChange(v[0] as T)} aria-label={label} spacing={0} className="w-full rounded-lg bg-muted p-0.5">
      {options.map(([v, text]) => (
        <ToggleGroupItem
          key={v}
          value={v}
          size="sm"
          className="h-7 flex-1 rounded-md! border-0 text-[12px] text-foreground/70 data-pressed:bg-background data-pressed:text-foreground data-pressed:shadow-sm"
        >
          {text}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/** Week start, 12h/24h, weekends, dimming, week numbers, working hours, time zone and density (kept in localStorage). */
export function SettingsPopover() {
  const settings = useCalendar((s) => s.settings)
  const update = useCalendar((s) => s.setSettings)
  const row = "flex items-center justify-between gap-3"
  const toggle = (key: keyof Settings, label: string) => (
    <div className={row}>
      <Label htmlFor={`set-${key}`} className="text-[13px] font-normal">
        {label}
      </Label>
      <Switch id={`set-${key}`} checked={!!settings[key]} onCheckedChange={(v) => update({ [key]: v } as Partial<Settings>)} />
    </div>
  )
  const hours = Array.from({ length: 25 }, (_, h) => h)
  return (
    <Popover>
      <Tip label="Settings">
        <PopoverTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Calendar settings" className="pointer-coarse:size-10" />}>
          <Settings2Icon />
        </PopoverTrigger>
      </Tip>
      <PopoverContent align="end" aria-label="Calendar settings" className="w-80 gap-4 p-4">
        <div className="text-[13px] font-semibold">Calendar settings</div>
        <div className="space-y-1.5">
          <span className="text-[12px] text-muted-foreground">Week starts on</span>
          <Segmented label="Week starts on" value={String(settings.weekStartsOn) as "0" | "1"} onChange={(v) => update({ weekStartsOn: Number(v) as 0 | 1 })} options={[["0", "Sunday"], ["1", "Monday"]]} />
        </div>
        <div className="space-y-1.5">
          <span className="text-[12px] text-muted-foreground">Time format</span>
          <Segmented label="Time format" value={settings.hour12 ? "12" : "24"} onChange={(v) => update({ hour12: v === "12" })} options={[["12", "1:00 PM"], ["24", "13:00"]]} />
        </div>
        <div className="space-y-1.5">
          <span className="text-[12px] text-muted-foreground">Density</span>
          <Segmented label="Density" value={settings.density} onChange={(v) => update({ density: v })} options={[["comfortable", "Comfortable"], ["compact", "Compact"]]} />
        </div>
        <div className="space-y-3 border-t pt-3">
          {toggle("showWeekends", "Show weekends")}
          {toggle("dimPast", "Dim past events")}
          {toggle("weekNumbers", "Week numbers in Month view")}
        </div>
        <div className="space-y-1.5 border-t pt-3">
          <span className="text-[12px] text-muted-foreground">Working hours</span>
          <div className="flex items-center gap-2">
            {(["workStart", "workEnd"] as const).map((key, i) => (
              <React.Fragment key={key}>
                {i === 1 && <span className="text-muted-foreground">–</span>}
                <Select
                  value={settings[key]}
                  onValueChange={(v) => {
                    const n = Number(v)
                    update(key === "workStart" ? { workStart: Math.min(n, settings.workEnd - 1) } : { workEnd: Math.max(n, settings.workStart + 1) })
                  }}
                >
                  <SelectTrigger size="sm" aria-label={key === "workStart" ? "Working hours start" : "Working hours end"} className="flex-1">
                    <SelectValue>{(v: number) => hourLabel(v % 24, settings.hour12).replace(":00", "") + (v === 24 ? " (midnight)" : "")}</SelectValue>
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {hours.slice(key === "workStart" ? 0 : 1, key === "workStart" ? 24 : 25).map((h) => (
                      <SelectItem key={h} value={h}>
                        {hourLabel(h % 24, settings.hour12)}
                        {h === 24 && " (midnight)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </React.Fragment>
            ))}
          </div>
        </div>
        <div className="space-y-1.5 border-t pt-3">
          <span className="text-[12px] text-muted-foreground">Time zone</span>
          <TimeZonePicker value={settings.timeZone} onChange={(tz) => update({ timeZone: tz })} className="w-full" />
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** A searchable list of every time zone with its offset ("Tehran · GMT+3:30"). */
export function TimeZonePicker({ value, onChange, className, id }: { value: string; onChange: (tz: string) => void; className?: string; id?: string }) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [now] = React.useState(() => Date.now())
  const zones = React.useMemo(() => (open ? allTimeZones().map((z) => ({ z, label: `${cityOf(z)} · ${offsetLabel(now, z)}`, region: z.split("/")[0] })) : []), [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const q = query.trim().toLowerCase()
  const shown = q ? zones.filter((x) => `${x.z} ${x.label}`.toLowerCase().replace(/_/g, " ").includes(q)) : zones
  return (
    <Popover open={open} onOpenChange={(v) => (setOpen(v), setQuery(""))}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            variant="outline"
            size="sm"
            role="combobox"
            aria-expanded={open}
            aria-label={`Time zone: ${cityOf(value)}`}
            className={cn("justify-between font-normal", className)}
          />
        }
      >
        <span className="truncate">
          {cityOf(value)} <span className="font-mono text-[11px] text-muted-foreground">{offsetLabel(now, value)}</span>
        </span>
        <ChevronsUpDownIcon className="text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Time zones" className="w-72 p-0">
        <Command shouldFilter={false} label="Time zones">
          <div className="flex items-center gap-2 border-b px-3">
            <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
            <CommandPrimitive.Input autoFocus value={query} onValueChange={setQuery} placeholder="City or region" className="h-10 w-full bg-transparent text-[13px] outline-none placeholder:text-muted-foreground" />
          </div>
          <CommandList className="max-h-64 p-1">
            <CommandEmpty>No time zone found.</CommandEmpty>
            {shown.slice(0, 200).map((x) => (
              <CommandPrimitive.Item
                key={x.z}
                value={x.z}
                onSelect={() => {
                  onChange(x.z)
                  setOpen(false)
                }}
                className={cn("flex cursor-default items-center justify-between gap-2 rounded-md px-2 py-1.5 text-[13px] outline-none data-[selected=true]:bg-accent", x.z === value && "font-medium")}
              >
                <span className="truncate">
                  {cityOf(x.z)} <span className="text-[11px] text-muted-foreground">{x.region}</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{offsetLabel(now, x.z)}</span>
              </CommandPrimitive.Item>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
