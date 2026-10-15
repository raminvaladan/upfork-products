/**
 * The editor's palette: table presets and room elements with their default sizes, plus the helpers that place
 * a new one (next free code in its zone, the zone under a point, duplicates).
 */
import type { Draft } from "immer";
import type { FloorElement, Localized, Point, TableShape } from "@/mock/types";
import type { Layout, LayoutTable } from "@/store/actions/floor";
import { uid } from "@/store/persist";
import { pointInPolygon, snap } from "../geometry";
import { eKey, tKey, type Key } from "./editor-store";

export type PaletteKind =
  | "round2"
  | "round4"
  | "square4"
  | "rect6"
  | "rect8"
  | "booth4"
  | "barSeat"
  | "wall"
  | "window"
  | "door"
  | "barCounter"
  | "kitchenPass"
  | "plant"
  | "column"
  | "label";

type TableDef = { shape: TableShape; seats: number; w: number; h: number };
type ElementDef = { kind: FloorElement["kind"]; w: number; h: number; label?: Localized };

export const TABLE_PRESETS: Partial<Record<PaletteKind, TableDef>> = {
  round2: { shape: "round", seats: 2, w: 72, h: 72 },
  round4: { shape: "round", seats: 4, w: 88, h: 88 },
  square4: { shape: "square", seats: 4, w: 88, h: 88 },
  rect6: { shape: "rect", seats: 6, w: 168, h: 88 },
  rect8: { shape: "rect", seats: 8, w: 216, h: 96 },
  booth4: { shape: "booth", seats: 4, w: 144, h: 88 },
  barSeat: { shape: "bar", seats: 1, w: 48, h: 48 },
};

// Default names for new elements are data (both languages), editable in the properties panel.
export const ELEMENT_PRESETS: Partial<Record<PaletteKind, ElementDef>> = {
  wall: { kind: "wall", w: 200, h: 12 },
  window: { kind: "window", w: 200, h: 12 },
  door: { kind: "door", w: 72, h: 24, label: { en: "Door", fa: "در" } },
  barCounter: { kind: "bar_counter", w: 320, h: 64, label: { en: "Bar", fa: "بار" } },
  kitchenPass: { kind: "kitchen_pass", w: 240, h: 52, label: { en: "Kitchen pass", fa: "پاس آشپزخانه" } },
  plant: { kind: "plant", w: 44, h: 44 },
  column: { kind: "column", w: 24, h: 24 },
  label: { kind: "label", w: 120, h: 24, label: { en: "Label", fa: "برچسب" } },
};

export const TABLE_KINDS = Object.keys(TABLE_PRESETS) as PaletteKind[];
export const ELEMENT_KINDS = Object.keys(ELEMENT_PRESETS) as PaletteKind[];

export function partyRange(shape: TableShape, seats: number) {
  if (shape === "bar") return { minParty: 1, maxParty: 1 };
  return { minParty: Math.max(1, seats - 2 >= 2 ? seats - 3 : 1), maxParty: seats + (shape === "rect" ? 2 : shape === "round" ? 1 : 0) };
}

export function zoneAt(l: Layout, p: Point): string | undefined {
  return Object.values(l.zones).find((z) => z.outline.length > 2 && pointInPolygon(p, z.outline))?.id;
}

/** The next code in a zone, following its tables' prefix ("T-11" after "T-10"). */
export function nextCode(l: Layout, zoneId: string | undefined, taken: Set<string> = new Set()): string {
  const all = Object.values(l.tables);
  const inZone = all.filter((t) => t.zoneId === zoneId);
  const prefixes = inZone.map((t) => t.code.match(/^([A-Za-z]+)-?\d+$/)?.[1]).filter(Boolean) as string[];
  const zone = zoneId ? l.zones[zoneId] : undefined;
  const prefix = prefixes.sort((a, b) => prefixes.filter((x) => x === b).length - prefixes.filter((x) => x === a).length)[0] ?? zone?.code?.[0]?.toUpperCase() ?? "T";
  const used = new Set([...all.map((t) => t.code.toUpperCase()), ...[...taken].map((c) => c.toUpperCase())]);
  for (let n = 1; n < 999; n++) {
    const code = `${prefix}-${String(n).padStart(2, "0")}`;
    if (!used.has(code.toUpperCase())) return code;
  }
  return `${prefix}-${Date.now() % 1000}`;
}

/** Adds a palette item centred on `at` (snapped) and returns its selection key. */
export function addItem(l: Draft<Layout>, kind: PaletteKind, at: Point, fallbackZone?: string): Key {
  const tdef = TABLE_PRESETS[kind];
  if (tdef) {
    const x = snap(at.x - tdef.w / 2);
    const y = snap(at.y - tdef.h / 2);
    const zoneId = zoneAt(l as Layout, { x: x + tdef.w / 2, y: y + tdef.h / 2 }) ?? fallbackZone ?? Object.keys(l.zones)[0];
    const code = nextCode(l as Layout, zoneId);
    const zone = l.zones[zoneId];
    const id = uid("tb");
    l.tables[id] = {
      id,
      code,
      label: { en: `${zone?.name.en ?? ""} · ${code}`, fa: `${zone?.name.fa ?? ""} · ${code}` },
      zoneId,
      seats: tdef.seats,
      ...partyRange(tdef.shape, tdef.seats),
      shape: tdef.shape,
      x,
      y,
      w: tdef.w,
      h: tdef.h,
      rotation: 0,
      mergeableWith: [],
      onlineReservable: tdef.shape !== "bar",
    };
    return tKey(id);
  }
  const edef = ELEMENT_PRESETS[kind]!;
  const id = uid("el");
  l.elements[id] = { id, kind: edef.kind, x: snap(at.x - edef.w / 2), y: snap(at.y - edef.h / 2), w: edef.w, h: edef.h, rotation: 0, label: edef.label ? { ...edef.label } : undefined };
  return eKey(id);
}

/** Copies items 24 units down-right; tables get fresh codes. Returns the new keys. */
export function duplicateItems(l: Draft<Layout>, keys: Key[]): Key[] {
  const out: Key[] = [];
  const taken = new Set<string>();
  for (const k of keys) {
    if (k.startsWith("t:")) {
      const src = l.tables[k.slice(2)];
      if (!src) continue;
      const id = uid("tb");
      const code = nextCode(l as Layout, src.zoneId, taken);
      taken.add(code);
      const copy: LayoutTable = { ...JSON.parse(JSON.stringify(src)), id, code, x: src.x + 24, y: src.y + 24, mergeableWith: [] };
      copy.label = { en: src.label.en.replace(src.code, code), fa: src.label.fa.replace(src.code, code) };
      l.tables[id] = copy;
      out.push(tKey(id));
    } else {
      const src = l.elements[k.slice(2)];
      if (!src) continue;
      const id = uid("el");
      l.elements[id] = { ...JSON.parse(JSON.stringify(src)), id, x: src.x + 24, y: src.y + 24 };
      out.push(eKey(id));
    }
  }
  return out;
}

/** Removes items; tables also leave their neighbours' merge lists. */
export function deleteItems(l: Draft<Layout>, keys: Key[]) {
  for (const k of keys) {
    const id = k.slice(2);
    if (k.startsWith("t:")) {
      delete l.tables[id];
      for (const t of Object.values(l.tables)) if (t.mergeableWith.includes(id)) t.mergeableWith = t.mergeableWith.filter((x) => x !== id);
    } else delete l.elements[id];
  }
}
