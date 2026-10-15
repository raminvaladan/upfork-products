"use client";

/** Zones manager: add, rename (en/fa), colour, floor material, draw the outline on the canvas, remove an empty zone. */
import { PenLine, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Zone } from "@/mock/types";
import { uid } from "@/store/persist";
import type { PanZoom } from "../map/use-pan-zoom";
import { snap } from "../geometry";
import { useEditor } from "./editor-store";

// Zone colours are data colours (the chart palette), stored with the zone.
const SWATCHES = ["#C9831A", "#3F62C4", "#3A9462", "#C8475E", "#1E97A5", "#8656A0"];
const FLOORS: Zone["floor"][] = ["wood", "porcelain", "stone", "carpet"];

export function ZonesPanel({ pz }: { pz: PanZoom }) {
  const t = useTranslations("floor.edit.zones");
  const tfloor = useTranslations("data.zoneFloor");
  const fmt = useFormat();
  const zones = useEditor((s) => s.layout?.zones);
  const tables = useEditor((s) => s.layout?.tables);
  const tool = useEditor((s) => s.tool);
  const commit = useEditor((s) => s.commit);
  const setTool = useEditor((s) => s.setTool);
  if (!zones || !tables) return null;
  const count = (id: string) => Object.values(tables).filter((x) => x.zoneId === id).length;
  const edit = (id: string, field: string, fn: (z: Zone) => void) =>
    commit((l) => {
      if (l.zones[id]) fn(l.zones[id] as Zone);
    }, `zone:${id}:${field}`);

  const add = () => {
    const el = document.querySelector<HTMLElement>("[data-editor-canvas]")?.getBoundingClientRect();
    const c = el ? pz.clientToCanvas(el.left + el.width / 2, el.top + el.height / 2) : { x: 800, y: 500 };
    const n = Object.keys(zones).length + 1;
    const id = uid("zn");
    const x = snap(c.x - 120);
    const y = snap(c.y - 80);
    commit((l) => {
      l.zones[id] = {
        id,
        code: `Z${n}`,
        // New zones start with a plain name in both languages (data, renamed right here).
        name: { en: `Zone ${n}`, fa: `بخش ${n.toLocaleString("fa-IR")}` },
        color: SWATCHES[n % SWATCHES.length],
        floor: "porcelain",
        outline: [
          { x, y },
          { x: x + 240, y },
          { x: x + 240, y: y + 160 },
          { x, y: y + 160 },
        ],
      };
    });
    setTool({ kind: "zone", zoneId: id, points: [] });
  };

  return (
    <div className="space-y-3">
      <ul className="space-y-2.5">
        {Object.values(zones).map((z) => {
          const n = count(z.id);
          const drawing = tool.kind === "zone" && tool.zoneId === z.id;
          return (
            <li key={z.id} className={cn("space-y-2 rounded-lg border p-2.5", drawing && "border-primary-ink bg-accent/40")}>
              <div className="flex items-center gap-1.5">
                {SWATCHES.map((c) => (
                  <button key={c} type="button" aria-label={t("colour")} aria-pressed={z.color === c} onClick={() => edit(z.id, "color", (d) => void (d.color = c))} className={cn("size-4 rounded-full ring-offset-2 ring-offset-card transition-shadow", z.color === c && "ring-2 ring-foreground/60")} style={{ background: c }} />
                ))}
                <span className="ms-auto text-[11px] text-muted-foreground">{t("tables", { n: fmt.integer(n) })}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <Input dir="ltr" value={z.name.en} onChange={(e) => edit(z.id, "en", (d) => void (d.name.en = e.target.value))} aria-label={t("nameEn")} className="h-8 text-sm" />
                <Input dir="rtl" value={z.name.fa} onChange={(e) => edit(z.id, "fa", (d) => void (d.name.fa = e.target.value))} aria-label={t("nameFa")} className="h-8 text-sm" />
              </div>
              <div className="flex items-center gap-1.5">
                <Select value={z.floor} onValueChange={(v) => edit(z.id, "floor", (d) => void (d.floor = v as Zone["floor"]))}>
                  <SelectTrigger size="sm" className="h-8 flex-1" aria-label={t("floor")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FLOORS.map((f) => (
                      <SelectItem key={f} value={f}>
                        {tfloor(f)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" variant={drawing ? "default" : "outline"} onClick={() => setTool(drawing ? { kind: "select" } : { kind: "zone", zoneId: z.id, points: [] })}>
                  <PenLine />
                  {drawing ? t("drawing") : t("draw")}
                </Button>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span>
                      <Button size="icon-sm" variant="ghost" disabled={n > 0} aria-label={t("remove")} onClick={() => commit((l) => void delete l.zones[z.id])}>
                        <Trash2 />
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>{n > 0 ? t("removeBlocked") : t("remove")}</TooltipContent>
                </Tooltip>
              </div>
            </li>
          );
        })}
      </ul>
      {tool.kind === "zone" ? <p className="rounded-md bg-chip-info px-2.5 py-2 text-xs text-chip-info-foreground">{t("drawHint")}</p> : null}
      <Button variant="outline" size="sm" className="w-full" onClick={add}>
        <Plus />
        {t("add")}
      </Button>
    </div>
  );
}
