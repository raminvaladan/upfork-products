import { clamp } from "../math";
import type { LayoutFn, LayoutParams } from "../types";
import { createTransform } from "./transform";

/** Gap between cells, as a share of the card width. */
const GRID_GAP = 0.1;
/** Share of the visible width the grid may take. */
const GRID_FILL_X = 0.84;
/** Share of the visible height the grid may take; the overlay's title needs the rest. */
const GRID_FILL_Y = 0.62;
/** Clear space kept above the grid for the corner navigation, as a share of the visible height. */
const GRID_TOP_MARGIN = 0.1;
/** Clear space kept between the grid and the floor (world units). */
const GRID_FLOOR_MARGIN = 0.08;
/** Cards are never bigger in the grid than this (1 = their size on the arc). */
const GRID_MAX_SCALE = 0.7;
/** Never smaller than this either: past it the grid pans to keep the active card in view instead of shrinking. */
const GRID_MIN_SCALE = 0.26;
/** The grid's centre sits this share of the visible height above the stage centre, clear of the title. */
const GRID_LIFT = 0.07;

export type GridShape = { columns: number; rows: number; scale: number };

/** The column count that gives the biggest cards in the room the view leaves, and the scale that comes with it. */
export function gridShape(
  n: number,
  params: Pick<LayoutParams, "cardWidth" | "cardHeight" | "viewWidth" | "viewHeight" | "viewTop" | "viewBottom" | "floorY">,
): GridShape {
  const gap = params.cardWidth * GRID_GAP;
  const roomX = params.viewWidth * GRID_FILL_X;
  const roomY = gridBand(params).height;
  let best: GridShape = { columns: 1, rows: Math.max(1, n), scale: 0 };
  for (let columns = 1; columns <= Math.max(1, n); columns++) {
    const rows = Math.ceil(n / columns);
    const width = columns * params.cardWidth + (columns - 1) * gap;
    const height = rows * params.cardHeight + (rows - 1) * gap;
    const scale = Math.min(roomX / width, roomY / height);
    if (scale > best.scale) best = { columns, rows, scale };
  }
  best.scale = clamp(best.scale, GRID_MIN_SCALE, GRID_MAX_SCALE);
  return best;
}

/** The vertical band the grid may use: under the navigation, above the floor (or its share of the view). */
function gridBand(params: Pick<LayoutParams, "viewHeight" | "viewTop" | "viewBottom" | "floorY">) {
  if (params.viewTop === undefined || params.viewBottom === undefined) {
    const height = params.viewHeight * GRID_FILL_Y;
    const centre = params.viewHeight * GRID_LIFT;
    return { height, centre };
  }
  const top = params.viewTop - params.viewHeight * GRID_TOP_MARGIN;
  const bottom = Math.max(params.viewBottom + params.viewHeight * 0.3, (params.floorY ?? -Infinity) + GRID_FLOOR_MARGIN);
  const height = Math.max(0.2, top - bottom);
  return { height, centre: (top + bottom) / 2 };
}

/**
 * A flat grid facing the camera, scaled to fit the room the view leaves, last row centred. Shown with the same camera
 * as the arc, so switching layouts never moves the camera. When there are too many rows to fit, the grid pans so the
 * active card's row stays in view.
 */
export const gridLayout: LayoutFn = (i, n, params, out = createTransform()) => {
  const { columns, rows, scale } = gridShape(n, params);
  const gap = params.cardWidth * GRID_GAP;
  const stepX = (params.cardWidth + gap) * scale;
  const stepY = (params.cardHeight + gap) * scale;
  const col = i % columns;
  const row = Math.floor(i / columns);
  const inRow = row === rows - 1 ? n - row * columns : columns;

  let y = ((rows - 1) / 2 - row) * stepY;
  const height = rows * stepY - gap * scale;
  const band = gridBand(params);
  const room = band.height;
  if (height > room) {
    // Continuous, so the pan glides with the carousel position instead of jumping row by row.
    const activeRow = clamp((params.position - (columns - 1) / 2) / columns, 0, rows - 1);
    const pan = ((rows - 1) / 2 - activeRow) * stepY;
    const limit = (height - room) / 2;
    y -= clamp(pan, -limit, limit);
  }

  out.position[0] = (col - (inRow - 1) / 2) * stepX;
  out.position[1] = y + band.centre;
  out.position[2] = 0;
  out.rotation[0] = out.rotation[1] = out.rotation[2] = 0;
  out.scale[0] = out.scale[1] = out.scale[2] = scale;
  out.bend = 0;
  out.opacity = 1;
  return out;
};
