"use client";

import { lazy, Suspense, useEffect, useLayoutEffect, useMemo } from "react";
import { useDesktop } from "./context";
import { naturalSize } from "./engine/scatter";
import { winKey } from "./engine/windowManager";
import type { MediaItem, RenderImage, Theme } from "./types";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const WindowShell = lazy(() => import("./MediaWindow").then((m) => ({ default: m.WindowShell })));

export type MediaWindowProps = {
  item: MediaItem;
  /** Centre on the stage in px. Default: the stage centre. */
  x?: number;
  y?: number;
  /** Shown or closed (controlled). Default true. */
  open?: boolean;
  onClose?: () => void;
  seed?: number;
  renderImage?: RenderImage;
  theme?: Theme;
};

/** A window on the desktop with no folder (a free widget): drag, focus, close and expand work; minimize does not. */
export function MediaWindow({ item, x, y, open = true, onClose, seed = 1, renderImage, theme }: MediaWindowProps) {
  const d = useDesktop();
  const folder = `free-${item.id}`;
  const key = winKey(folder, item.id);
  const natural = useMemo(() => naturalSize(item, seed), [item, seed]);
  useIso(() => {
    d.wm.register(folder, [item.id], true);
    return () => d.wm.unregister(folder);
  }, [d.wm, folder, item.id]);
  useEffect(() => {
    if (open) d.wm.restore(key);
    else d.wm.close(key);
  }, [open, key, d.wm]);
  const sw = d.stage?.w;
  const sh = d.stage?.h;
  const target = useMemo(
    () =>
      sw === undefined || sh === undefined
        ? null
        : { x: (x ?? sw / 2) - natural.w / 2, y: (y ?? sh / 2) - natural.h / 2, w: natural.w, h: natural.h, scale: 1, rotate: 0 },
    [sw, sh, x, y, natural],
  );
  return (
    <div className="md-group" role="group" aria-label={item.title}>
      <Suspense fallback={null}>
        <WindowShell
        standalone
        wkey={key}
        item={item}
        folder={folder}
        label={item.title}
        natural={natural}
        target={target}
        index={0}
        box={null}
        peekIndex={-1}
        renderImage={renderImage}
        theme={theme}
        onClosed={onClose}
        />
      </Suspense>
    </div>
  );
}
