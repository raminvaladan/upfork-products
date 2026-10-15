"use client";

/** Properties of one table: code, names (en/fa), zone, seats, shape, party range, merge partners, online booking, geometry. */
import { useTranslations } from "next-intl";
import { useId } from "react";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { TableShape } from "@/mock/types";
import type { LayoutTable } from "@/store/actions/floor";
import type { Draft } from "immer";
import { tableCenter } from "../map/table-node";
import { tKey, useEditor } from "./editor-store";
import { Field, Geometry } from "./fields";
import { partyRange } from "./palette-defs";

const SHAPES: TableShape[] = ["round", "square", "rect", "booth", "bar"];

export function TableProps({ id }: { id: string }) {
  const t = useTranslations("floor.edit.props");
  const tshape = useTranslations("data.tableShape");
  const fmt = useFormat();
  const l = useL();
  const uidCode = useId();
  const uidEn = useId();
  const uidFa = useId();
  const table = useEditor((s) => s.layout?.tables[id]);
  const tables = useEditor((s) => s.layout?.tables);
  const zones = useEditor((s) => s.layout?.zones);
  const commit = useEditor((s) => s.commit);
  if (!table || !tables || !zones) return null;

  const edit = (field: string, fn: (d: Draft<LayoutTable>) => void) =>
    commit((lay) => {
      const d = lay.tables[id];
      if (d) fn(d);
    }, `${id}:${field}`);

  const near = Object.values(tables)
    .filter((x) => x.id !== id)
    .map((x) => ({ x, d: Math.hypot(tableCenter(x).x - tableCenter(table).x, tableCenter(x).y - tableCenter(table).y) }))
    .filter(({ x, d }) => x.zoneId === table.zoneId || d < 260 || table.mergeableWith.includes(x.id))
    .sort((a, b) => a.d - b.d)
    .slice(0, 10)
    .map(({ x }) => x);

  const toggleMerge = (other: string) =>
    commit((lay) => {
      const a = lay.tables[id];
      const b = lay.tables[other];
      if (!a || !b) return;
      const on = a.mergeableWith.includes(other);
      a.mergeableWith = on ? a.mergeableWith.filter((x) => x !== other) : [...a.mergeableWith, other];
      b.mergeableWith = on ? b.mergeableWith.filter((x) => x !== id) : [...b.mergeableWith, id];
    });

  return (
    <div className="space-y-4">
      <Field label={t("code")} htmlFor={uidCode}>
        <Input
          id={uidCode}
          dir="ltr"
          value={table.code}
          onChange={(e) => {
            const code = e.target.value.toUpperCase().slice(0, 8);
            edit("code", (d) => {
              if (d.label.en.endsWith(d.code)) d.label.en = d.label.en.slice(0, d.label.en.length - d.code.length) + code;
              if (d.label.fa.endsWith(d.code)) d.label.fa = d.label.fa.slice(0, d.label.fa.length - d.code.length) + code;
              d.code = code;
            });
          }}
          className="h-8 font-mono text-sm"
        />
      </Field>
      <div className="grid grid-cols-2 gap-2.5">
        <Field label={t("labelEn")} htmlFor={uidEn}>
          <Input id={uidEn} dir="ltr" value={table.label.en} onChange={(e) => edit("labelEn", (d) => void (d.label.en = e.target.value))} className="h-8 text-sm" />
        </Field>
        <Field label={t("labelFa")} htmlFor={uidFa}>
          <Input id={uidFa} dir="rtl" value={table.label.fa} onChange={(e) => edit("labelFa", (d) => void (d.label.fa = e.target.value))} className="h-8 text-sm" />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Field label={t("zone")}>
          <Select value={table.zoneId} onValueChange={(v) => edit("zone", (d) => void (d.zoneId = v))}>
            <SelectTrigger size="sm" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.values(zones).map((z) => (
                <SelectItem key={z.id} value={z.id}>
                  <span className="size-2 rounded-full" style={{ background: z.color }} aria-hidden />
                  {l.t(z.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={t("shape")}>
          <Select
            value={table.shape}
            onValueChange={(v) =>
              edit("shape", (d) => {
                const shape = v as TableShape;
                d.shape = shape;
                if (shape === "bar") Object.assign(d, { seats: 1, w: 48, h: 48 });
                if (shape === "round") d.h = d.w = Math.max(d.w, d.h) > 120 ? 104 : Math.max(d.w, d.h);
                Object.assign(d, partyRange(shape, d.seats));
              })
            }
          >
            <SelectTrigger size="sm" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SHAPES.map((s) => (
                <SelectItem key={s} value={s}>
                  {tshape(s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        <Field label={t("seats")}>
          <NumberStepper size="sm" value={table.seats} min={1} max={20} onChange={(v) => edit("seats", (d) => Object.assign(d, { seats: v }, partyRange(d.shape, v)))} label={t("seats")} />
        </Field>
        <Field label={t("minParty")}>
          <NumberStepper size="sm" value={table.minParty} min={1} max={table.maxParty} onChange={(v) => edit("min", (d) => void (d.minParty = v))} label={t("minParty")} />
        </Field>
        <Field label={t("maxParty")}>
          <NumberStepper size="sm" value={table.maxParty} min={table.minParty} max={30} onChange={(v) => edit("max", (d) => void (d.maxParty = v))} label={t("maxParty")} />
        </Field>
      </div>
      <Field label={t("mergeable")}>
        <div className="flex flex-wrap gap-1.5">
          {near.map((x) => {
            const on = table.mergeableWith.includes(x.id);
            return (
              <button key={x.id} type="button" aria-pressed={on} onClick={() => toggleMerge(x.id)} className={cn("h-7 rounded-full border px-2.5 text-xs font-medium tabular-nums transition-colors", on ? "border-primary-ink bg-accent text-accent-foreground" : "bg-card text-muted-foreground hover:bg-muted")}>
                {fmt.digits(x.code)}
              </button>
            );
          })}
        </div>
      </Field>
      <label className="flex items-center justify-between gap-3 rounded-md border px-3 py-2">
        <span className="text-sm">
          {t("online")}
          <span className="block text-[11px] text-muted-foreground">{t("onlineHint")}</span>
        </span>
        <Switch checked={table.onlineReservable} onCheckedChange={(v) => edit("online", (d) => void (d.onlineReservable = v))} />
      </label>
      <Geometry k={tKey(id)} />
    </div>
  );
}
