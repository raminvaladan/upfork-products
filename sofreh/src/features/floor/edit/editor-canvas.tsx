"use client";

/**
 * The editor's drawing: the draft room on the same materials as the live map, an 8-unit grid (40-unit lines),
 * zone outlines, every element and table as a selectable item, selection frames with resize and rotate handles,
 * alignment guides, the marquee and the zone being drawn. Problems (overlaps, duplicate codes) show in pomegranate.
 */
import { useEffect, useState, type DragEvent } from "react";
import { TableShape } from "@/components/domain/table-shape";
import { useFormat, useL } from "@/hooks/use-format";
import type { FloorElement } from "@/mock/types";
import type { LayoutTable } from "@/store/actions/floor";
import { CANVAS } from "../geometry";
import type { PanZoom } from "../map/use-pan-zoom";
import { EMPTY_CHAIR, tableTransform } from "../map/table-node";
import { ElementShape, MapText } from "../room/element-shape";
import { FloorDefs, floorVars } from "../room/floor-defs";
import { elementTransform, RoomLayer, zonePath } from "../room/room-layer";
import { eKey, itemOf, tKey, useEditor, type Key } from "./editor-store";
import { addItem, type PaletteKind } from "./palette-defs";
import type { useEditorGestures } from "./use-editor-gestures";

export const DND_TYPE = "application/x-sofreh-floor";
const HANDLES = [
  ["nw", 0, 0, "nwse"],
  ["n", 0.5, 0, "ns"],
  ["ne", 1, 0, "nesw"],
  ["e", 1, 0.5, "ew"],
  ["se", 1, 1, "nwse"],
  ["s", 0.5, 1, "ns"],
  ["sw", 0, 1, "nesw"],
  ["w", 0, 0.5, "ew"],
] as const;

function Frame({
  k,
  item,
  keyId,
  handles,
  bad,
}: {
  k: number;
  item: { x: number; y: number; w: number; h: number; rotation: number };
  keyId: Key;
  handles: boolean;
  bad?: boolean;
}) {
  const hs = 9 / k;
  const gap = 4 / k;
  return (
    <g transform={elementTransform(item)}>
      <rect
        x={-gap}
        y={-gap}
        width={item.w + gap * 2}
        height={item.h + gap * 2}
        fill="none"
        stroke={bad ? "var(--destructive)" : "var(--primary-ink)"}
        strokeWidth={1.5 / k}
        strokeDasharray={`${5 / k} ${3 / k}`}
        pointerEvents="none"
      />
      {handles ? (
        <>
          <line
            x1={item.w / 2}
            x2={item.w / 2}
            y1={-gap}
            y2={-26 / k}
            stroke="var(--primary-ink)"
            strokeWidth={1.25 / k}
            pointerEvents="none"
          />
          <circle
            cx={item.w / 2}
            cy={-30 / k}
            r={6 / k}
            fill="var(--card)"
            stroke="var(--primary-ink)"
            strokeWidth={1.75 / k}
            data-handle="rot"
            data-key={keyId}
            className="cursor-grab"
          />
          {HANDLES.map(([h, fx, fy, cur]) => (
            <rect
              key={h}
              x={item.w * fx - hs / 2}
              y={item.h * fy - hs / 2}
              width={hs}
              height={hs}
              rx={2 / k}
              fill="var(--card)"
              stroke="var(--primary-ink)"
              strokeWidth={1.5 / k}
              data-handle={h}
              data-key={keyId}
              style={{ cursor: `${cur}-resize` }}
            />
          ))}
        </>
      ) : null}
    </g>
  );
}

function EditableTable({ t, bad }: { t: LayoutTable; bad: boolean }) {
  const fmt = useFormat();
  return (
    <g data-key={tKey(t.id)} className="cursor-move">
      <g transform={tableTransform(t)}>
        <TableShape shape={t.shape} w={t.w} h={t.h} seats={t.seats} status="available" idSuffix={`-ed-${t.id}`} emptyChair={EMPTY_CHAIR} />
        {bad ? (
          <rect
            x={-6}
            y={-6}
            width={t.w + 12}
            height={t.h + 12}
            rx={10}
            fill="var(--destructive)"
            fillOpacity="0.12"
            stroke="var(--destructive)"
            strokeWidth="2"
          />
        ) : null}
      </g>
      <MapText
        x={t.x + t.w / 2}
        y={t.y + t.h / 2}
        size={t.shape === "bar" ? 9.5 : 14}
        cap={1.8}
        weight={700}
        fill={bad ? "var(--destructive-ink)" : "var(--foreground)"}
      >
        {fmt.digits(t.code || "?")}
      </MapText>
    </g>
  );
}

function EditableElement({ e, label }: { e: FloorElement; label: string }) {
  const pad = Math.max(0, (14 - Math.min(e.w, e.h)) / 2);
  return (
    <g data-key={eKey(e.id)} transform={elementTransform(e)} className="cursor-move">
      <ElementShape el={e} label={label} />
      <rect x={-pad} y={-pad} width={e.w + pad * 2} height={e.h + pad * 2} fill="transparent" />
    </g>
  );
}

export function EditorCanvas({
  pz,
  gestures,
  bad,
  fallbackZone,
}: {
  pz: PanZoom;
  gestures: ReturnType<typeof useEditorGestures>;
  bad: Set<Key>;
  fallbackZone?: string;
}) {
  const l = useL();
  const layout = useEditor((s) => s.layout);
  const selection = useEditor((s) => s.selection);
  const guides = useEditor((s) => s.guides);
  const tool = useEditor((s) => s.tool);
  const snapOn = useEditor((s) => s.snap);
  const { container, group, onKeyDown, subscribe } = pz;
  const [k, setK] = useState(0.6);
  useEffect(() => subscribe((v) => setK(v.k)), [subscribe]);
  const zones = layout ? Object.values(layout.zones) : [];

  const onDrop = (e: DragEvent) => {
    const kind = e.dataTransfer.getData(DND_TYPE) as PaletteKind;
    if (!kind) return;
    e.preventDefault();
    const p = pz.clientToCanvas(e.clientX, e.clientY);
    const s = useEditor.getState();
    const out: { key?: Key } = {};
    s.commit((d) => {
      out.key = addItem(d, kind, p, fallbackZone);
    });
    if (out.key) s.select([out.key]);
  };

  return (
    <div
      ref={container}
      className="relative size-full touch-none overflow-hidden outline-none select-none data-[panning]:cursor-grabbing"
      onDragOver={(e) => e.dataTransfer.types.includes(DND_TYPE) && e.preventDefault()}
      onDrop={onDrop}
      onKeyDown={onKeyDown}
    >
      <svg
        className={tool.kind === "zone" ? "absolute inset-0 size-full cursor-crosshair" : "absolute inset-0 size-full"}
        style={{ ...floorVars, direction: "ltr" }}
        onPointerDown={gestures.onPointerDown}
        onPointerMove={gestures.onPointerMove}
        onPointerUp={gestures.onPointerUp}
        onPointerCancel={gestures.onPointerUp}
        onDoubleClick={gestures.onDoubleClick}
      >
        <FloorDefs prefix="ed" />
        <defs>
          <pattern id="ed-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" stroke="var(--muted-foreground)" strokeOpacity="0.16" strokeWidth="1" />
          </pattern>
        </defs>
        <g ref={group}>
          {layout ? (
            <>
              <RoomLayer zones={zones} elements={[]} prefix="ed" />
              {snapOn ? (
                <rect
                  x={-800}
                  y={-600}
                  width={CANVAS.w + 1600}
                  height={CANVAS.h + 1200}
                  fill="url(#ed-grid)"
                  pointerEvents="none"
                />
              ) : null}
              {zones.map((z) => (
                <path
                  key={z.id}
                  d={zonePath(z)}
                  fill="none"
                  stroke={z.color}
                  strokeOpacity="0.8"
                  strokeWidth={1.5 / k}
                  strokeDasharray={`${8 / k} ${5 / k}`}
                  pointerEvents="none"
                />
              ))}
              {Object.values(layout.elements).map((e) => (
                <EditableElement key={e.id} e={e} label={l.t(e.label)} />
              ))}
              {Object.values(layout.tables).map((t) => (
                <EditableTable key={t.id} t={t} bad={bad.has(tKey(t.id))} />
              ))}
              {selection.map((key) => {
                const it = itemOf(layout, key);
                return it ? (
                  <Frame key={key} k={k} item={it} keyId={key} handles={selection.length === 1} bad={bad.has(key)} />
                ) : null;
              })}
              {guides.map((g, i) =>
                g.axis === "x" ? (
                  <line
                    key={i}
                    x1={g.at}
                    x2={g.at}
                    y1={g.from}
                    y2={g.to}
                    stroke="var(--destructive)"
                    strokeWidth={1 / k}
                    pointerEvents="none"
                  />
                ) : (
                  <line
                    key={i}
                    y1={g.at}
                    y2={g.at}
                    x1={g.from}
                    x2={g.to}
                    stroke="var(--destructive)"
                    strokeWidth={1 / k}
                    pointerEvents="none"
                  />
                ),
              )}
              {gestures.marquee ? (
                <rect
                  x={gestures.marquee.minX}
                  y={gestures.marquee.minY}
                  width={gestures.marquee.maxX - gestures.marquee.minX}
                  height={gestures.marquee.maxY - gestures.marquee.minY}
                  fill="var(--primary)"
                  fillOpacity="0.08"
                  stroke="var(--primary-ink)"
                  strokeWidth={1 / k}
                  strokeDasharray={`${4 / k} ${3 / k}`}
                  pointerEvents="none"
                />
              ) : null}
              {tool.kind === "zone" ? (
                <g pointerEvents="none">
                  <polyline
                    points={[...tool.points, ...(gestures.pointer ? [gestures.pointer] : [])]
                      .map((p) => `${p.x},${p.y}`)
                      .join(" ")}
                    fill={layout.zones[tool.zoneId]?.color ?? "var(--primary)"}
                    fillOpacity="0.12"
                    stroke={layout.zones[tool.zoneId]?.color ?? "var(--primary-ink)"}
                    strokeWidth={2 / k}
                  />
                  {tool.points.map((p, i) => (
                    <circle
                      key={i}
                      cx={p.x}
                      cy={p.y}
                      r={(i === 0 ? 6 : 4) / k}
                      fill="var(--card)"
                      stroke={layout.zones[tool.zoneId]?.color ?? "var(--primary-ink)"}
                      strokeWidth={2 / k}
                    />
                  ))}
                </g>
              ) : null}
            </>
          ) : null}
        </g>
      </svg>
    </div>
  );
}
