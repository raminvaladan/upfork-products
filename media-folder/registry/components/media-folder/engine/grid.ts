import type { DesktopCell } from "../types";
import type { Box } from "./separate";

/** Finder's icon grid: 112×128 cells with 24px gutters, laid out from a centre cell that sits in the stage centre. */
export const CELL = { w: 112, h: 128, pitchX: 136, pitchY: 152 } as const;
/** Icon artwork inside a cell (the label goes below). */
export const ICON = { w: 112, h: 88 } as const;
/** Where windows come out of: 10px above the front panel's top edge, in icon coordinates. */
export const MOUTH = { x: 56, y: 14 } as const;

const EDGE = 8;

/** How many cells fit on each side of the centre one. */
export function cellRange(stage: { w: number; h: number }) {
  return {
    cols: Math.max(0, Math.floor((stage.w / 2 - CELL.w / 2 - EDGE) / CELL.pitchX)),
    rows: Math.max(0, Math.floor((stage.h / 2 - CELL.h / 2 - EDGE) / CELL.pitchY)),
  };
}

const clamp = (v: number, a: number) => Math.max(-a, Math.min(a, v));

/** A cell moved onto the stage when the stage is too small for it. */
export function fitCell(cell: DesktopCell, stage: { w: number; h: number }): DesktopCell {
  const { cols, rows } = cellRange(stage);
  return { col: clamp(cell.col, cols), row: clamp(cell.row, rows) };
}

/** The cell's box on the stage (fractional cells are free positions, used when the grid is off). */
export function cellBox(cell: DesktopCell, stage: { w: number; h: number }): Box {
  const c = fitCell(cell, stage);
  return { x: stage.w / 2 - CELL.w / 2 + c.col * CELL.pitchX, y: stage.h / 2 - CELL.h / 2 + c.row * CELL.pitchY, w: CELL.w, h: CELL.h };
}

/** The same position as CSS, so a server render puts the folder where the client will. */
export function cellStyle(cell: DesktopCell) {
  return {
    left: `calc(50% - ${CELL.w / 2}px + ${cell.col * CELL.pitchX}px)`,
    top: `calc(50% - ${CELL.h / 2}px + ${cell.row * CELL.pitchY}px)`,
  };
}

/** Phones: folders in one row at the top, centred. */
export function phoneBox(index: number, count: number, stageW: number): Box {
  return { x: stageW / 2 - CELL.w / 2 + (index - (count - 1) / 2) * CELL.pitchX, y: 16, w: CELL.w, h: CELL.h };
}

/** The cell under a point (top-left of a dropped icon), rounded to the grid or kept free. */
export function cellAt(x: number, y: number, stage: { w: number; h: number }, snap: boolean): DesktopCell {
  const col = (x - (stage.w / 2 - CELL.w / 2)) / CELL.pitchX;
  const row = (y - (stage.h / 2 - CELL.h / 2)) / CELL.pitchY;
  return snap ? { col: Math.round(col), row: Math.round(row) } : { col, row };
}

/** The free cell nearest `want` (spiralling out), never one in `taken`. */
export function nearestFree(want: DesktopCell, taken: DesktopCell[], stage: { w: number; h: number }): DesktopCell {
  const { cols, rows } = cellRange(stage);
  const start = fitCell(want, stage);
  const free = (c: DesktopCell) => !taken.some((t) => Math.abs(t.col - c.col) < 0.5 && Math.abs(t.row - c.row) < 0.5);
  if (free(start)) return start;
  let best: DesktopCell | null = null;
  let bestD = Infinity;
  for (let col = -cols; col <= cols; col++) {
    for (let row = -rows; row <= rows; row++) {
      const c = { col, row };
      const d = Math.hypot(col - start.col, (row - start.row) * 1.1);
      if (d < bestD && free(c)) {
        best = c;
        bestD = d;
      }
    }
  }
  return best ?? start;
}

/** Thumbnail slots peeking out of the folder, in icon coordinates: centre and tilt. */
export const SLOTS = [
  { cx: 34, cy: 26, r: -12 },
  { cx: 56, cy: 22, r: 4 },
  { cx: 78, cy: 27, r: 9 },
] as const;
export const THUMB = 44;
