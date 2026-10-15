/**
 * The demo room on a 1600 × 1000 canvas: Main Hall (T-01…T-10), Terrace (G-01…G-06),
 * Private Room (P-01, P-02) and Bar (B-01…B-06). The same codes are used on every page.
 */
import type { DiningTable, FloorElement, TableShape, Zone } from "@/mock/types";

export const FLOOR_W = 1600;
export const FLOOR_H = 1000;

export const zoneDefs: Zone[] = [
  { id: "main", code: "MH", name: { en: "Main Hall", fa: "سالن اصلی" }, color: "#C9831A", floor: "wood", outline: [ { x: 40, y: 40 }, { x: 980, y: 40 }, { x: 980, y: 620 }, { x: 40, y: 620 } ] },
  { id: "terrace", code: "TR", name: { en: "Terrace", fa: "تراس" }, color: "#3A9462", floor: "stone", outline: [ { x: 40, y: 640 }, { x: 980, y: 640 }, { x: 980, y: 960 }, { x: 40, y: 960 } ] },
  { id: "private", code: "PR", name: { en: "Private Room", fa: "سالن خصوصی" }, color: "#8656A0", floor: "carpet", outline: [ { x: 1000, y: 460 }, { x: 1560, y: 460 }, { x: 1560, y: 960 }, { x: 1000, y: 960 } ] },
  { id: "bar", code: "BR", name: { en: "Bar", fa: "بار" }, color: "#3F62C4", floor: "wood", outline: [ { x: 1000, y: 40 }, { x: 1560, y: 40 }, { x: 1560, y: 440 }, { x: 1000, y: 440 } ] },
];

type TableDef = [code: string, zone: string, shape: TableShape, seats: number, x: number, y: number, w: number, h: number, extra?: Partial<DiningTable>];

const tableDefs: TableDef[] = [
  ["T-01", "main", "square", 2, 112, 150, 68, 68],
  ["T-02", "main", "square", 2, 238, 150, 68, 68],
  ["T-03", "main", "square", 4, 790, 140, 88, 88],
  ["T-04", "main", "square", 4, 112, 300, 88, 88],
  ["T-05", "main", "round", 4, 300, 300, 88, 88],
  ["T-06", "main", "rect", 6, 470, 302, 168, 88],
  ["T-07", "main", "round", 4, 724, 300, 88, 88],
  ["T-08", "main", "rect", 6, 112, 470, 168, 88],
  ["T-09", "main", "booth", 4, 424, 488, 148, 92],
  ["T-10", "main", "booth", 4, 640, 488, 148, 92],
  ["G-01", "terrace", "round", 4, 120, 700, 88, 88],
  ["G-02", "terrace", "round", 2, 420, 708, 72, 72],
  ["G-03", "terrace", "round", 4, 700, 700, 88, 88],
  ["G-04", "terrace", "round", 2, 270, 846, 72, 72],
  ["G-05", "terrace", "round", 4, 560, 838, 88, 88],
  ["G-06", "terrace", "round", 2, 846, 846, 72, 72],
  ["P-01", "private", "rect", 10, 1110, 560, 260, 100, { mergeableWith: [] }],
  ["P-02", "private", "rect", 8, 1110, 742, 220, 100, { mergeableWith: [] }],
  ["B-01", "bar", "bar", 1, 1080, 200, 48, 48],
  ["B-02", "bar", "bar", 1, 1160, 200, 48, 48],
  ["B-03", "bar", "bar", 1, 1240, 200, 48, 48],
  ["B-04", "bar", "bar", 1, 1320, 200, 48, 48],
  ["B-05", "bar", "bar", 1, 1400, 200, 48, 48],
  ["B-06", "bar", "bar", 1, 1480, 200, 48, 48],
];

/** Tables that sit next to each other and can be pushed together. */
const merges: [string, string][] = [
  ["T-01", "T-02"],
  ["T-04", "T-05"],
  ["T-06", "T-07"],
  ["T-09", "T-10"],
  ["P-01", "P-02"],
  ["G-02", "G-03"],
  ["G-04", "G-05"],
];

export function buildTables(): DiningTable[] {
  return tableDefs.map(([code, zone, shape, seats, x, y, w, h, extra]) => {
    const id = code.toLowerCase();
    const mergeableWith = merges.filter((m) => m.includes(code)).map((m) => (m[0] === code ? m[1] : m[0]).toLowerCase());
    const zoneName = zoneDefs.find((z) => z.id === zone)!.name;
    return {
      id,
      code,
      label: { en: `${zoneName.en} · ${code}`, fa: `${zoneName.fa} · ${code}` },
      zoneId: zone,
      seats,
      minParty: shape === "bar" ? 1 : Math.max(1, seats - 2 >= 2 ? seats - 3 : 1),
      maxParty: shape === "bar" ? 1 : seats + (shape === "rect" ? 2 : shape === "round" ? 1 : 0),
      shape,
      x,
      y,
      w,
      h,
      rotation: 0,
      mergeableWith,
      onlineReservable: zone !== "bar",
      status: "available",
      ...extra,
      ...(extra?.mergeableWith ? { mergeableWith } : {}),
    } satisfies DiningTable;
  });
}

const el = (id: string, kind: FloorElement["kind"], x: number, y: number, w: number, h: number, label?: FloorElement["label"]): FloorElement => ({
  id,
  kind,
  x,
  y,
  w,
  h,
  rotation: 0,
  label,
});

export const floorElementDefs: FloorElement[] = [
  // Outer shell
  el("wall-top", "wall", 34, 34, 1532, 12),
  el("wall-left-a", "wall", 34, 34, 12, 330),
  el("wall-left-b", "wall", 34, 450, 12, 516),
  el("wall-right", "wall", 1554, 34, 12, 932),
  el("wall-bottom", "wall", 34, 954, 1532, 12),
  el("door-entrance", "door", 28, 364, 24, 86, { en: "Entrance", fa: "ورودی" }),
  // Hall ↔ terrace: glazing with a door
  el("window-terrace-a", "window", 46, 624, 360, 12),
  el("window-terrace-b", "window", 470, 624, 400, 12),
  el("door-terrace", "door", 406, 618, 64, 24, { en: "Terrace", fa: "تراس" }),
  el("wall-terrace-end", "wall", 870, 624, 116, 12),
  // Hall ↔ bar partition with an opening
  el("wall-bar-a", "wall", 986, 34, 12, 150),
  el("wall-bar-b", "wall", 986, 312, 12, 140),
  // Private room
  el("wall-private-top", "wall", 986, 446, 300, 12),
  el("door-private", "door", 1286, 440, 84, 24, { en: "Private room", fa: "سالن خصوصی" }),
  el("wall-private-top-b", "wall", 1370, 446, 196, 12),
  el("wall-private-left", "wall", 986, 446, 12, 520),
  // Service
  el("kitchen-pass", "kitchen_pass", 430, 46, 290, 52, { en: "Kitchen pass", fa: "پاس آشپزخانه" }),
  el("bar-counter", "bar_counter", 1056, 96, 470, 64, { en: "Bar", fa: "بار" }),
  // Columns and plants
  el("col-1", "column", 376, 206, 26, 26),
  el("col-2", "column", 652, 206, 26, 26),
  el("plant-1", "plant", 58, 560, 44, 44),
  el("plant-2", "plant", 912, 60, 44, 44),
  el("plant-3", "plant", 58, 892, 44, 44),
  el("plant-4", "plant", 912, 892, 44, 44),
  el("plant-5", "plant", 1500, 892, 44, 44),
  el("plant-6", "plant", 1500, 380, 40, 40),
  el("plant-7", "plant", 690, 660, 36, 36),
  el("label-host", "label", 64, 330, 120, 24, { en: "Host stand", fa: "میز پذیرش" }),
];
