"use client";

/** The editor palette: tables and room elements. Click adds one in the middle of the view; drag drops it where you let go. */
import { useTranslations } from "next-intl";
import { TableShape } from "@/components/domain/table-shape";
import { cn } from "@/lib/utils";
import type { PanZoom } from "../map/use-pan-zoom";
import { EMPTY_CHAIR } from "../map/table-node";
import { ElementShape } from "../room/element-shape";
import { floorVars } from "../room/floor-defs";
import { DND_TYPE } from "./editor-canvas";
import { useEditor, type Key } from "./editor-store";
import { addItem, ELEMENT_KINDS, ELEMENT_PRESETS, TABLE_KINDS, TABLE_PRESETS, type PaletteKind } from "./palette-defs";

function Preview({ kind }: { kind: PaletteKind }) {
  const td = TABLE_PRESETS[kind];
  const ed = ELEMENT_PRESETS[kind];
  const w = td?.w ?? ed!.w;
  const h = td?.h ?? ed!.h;
  const pad = td ? 26 : 10;
  const size = Math.max(w, h * 1.3) + pad * 2;
  return (
    <svg viewBox={`${w / 2 - size / 2} ${h / 2 - size / 2.6} ${size} ${size / 1.3}`} className="h-7 w-9 shrink-0" style={{ ...floorVars, direction: "ltr" }} aria-hidden>
      {td ? <TableShape shape={td.shape} w={td.w} h={td.h} seats={td.seats} status="available" idSuffix={`-pal-${kind}`} emptyChair={EMPTY_CHAIR} /> : <ElementShape el={{ id: kind, kind: ed!.kind, x: 0, y: 0, w, h, rotation: 0 }} />}
    </svg>
  );
}

export function Palette({ pz, fallbackZone, className, strip }: { pz: PanZoom; fallbackZone?: string; className?: string; strip?: boolean }) {
  const t = useTranslations("floor.edit");
  const add = (kind: PaletteKind) => {
    const el = document.querySelector<HTMLElement>("[data-editor-canvas]");
    const r = el?.getBoundingClientRect();
    const p = r ? pz.clientToCanvas(r.left + r.width / 2, r.top + r.height / 2) : { x: 800, y: 500 };
    const s = useEditor.getState();
    const out: { key?: Key } = {};
    s.commit((d) => {
      out.key = addItem(d, kind, p, fallbackZone);
    });
    if (out.key) s.select([out.key]);
  };
  const item = (kind: PaletteKind) => (
    <li key={kind}>
      <button
        type="button"
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(DND_TYPE, kind);
          e.dataTransfer.effectAllowed = "copy";
        }}
        onClick={() => add(kind)}
        className="flex w-full cursor-grab items-center gap-2 rounded-md px-2 py-1.5 text-start text-[0.8125rem] transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
      >
        <Preview kind={kind} />
        <span className="truncate">{t(`palette.${kind}`)}</span>
      </button>
    </li>
  );
  if (strip)
    return (
      <div className={cn("overflow-x-auto bg-card [scrollbar-width:thin]", className)} role="toolbar" aria-label={t("palette.title")}>
        <ul className="flex w-max items-center gap-0.5 p-1.5 [&_button]:flex-col [&_button]:gap-0.5 [&_button]:px-2 [&_button]:py-1 [&_button]:text-[11px]">
          {[...TABLE_KINDS, ...ELEMENT_KINDS].map(item)}
        </ul>
      </div>
    );
  return (
    <aside className={cn("flex flex-col overflow-hidden rounded-lg border bg-card shadow-xs", className)} aria-label={t("palette.title")}>
      <div className="border-b px-3 py-2.5">
        <h2 className="text-sm font-semibold">{t("palette.title")}</h2>
        <p className="text-[11px] text-muted-foreground">{t("palette.hint")}</p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        <p className="px-2 pt-1.5 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase rtl:tracking-normal">{t("palette.tables")}</p>
        <ul>{TABLE_KINDS.map(item)}</ul>
        <p className="px-2 pt-3 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase rtl:tracking-normal">{t("palette.room")}</p>
        <ul>{ELEMENT_KINDS.map(item)}</ul>
      </div>
    </aside>
  );
}
