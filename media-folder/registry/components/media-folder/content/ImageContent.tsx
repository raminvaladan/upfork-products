"use client";

import { useCallback, useState } from "react";
import { useWin } from "../context";
import type { ImageItem } from "../types";

/** A picture filling its window: blurred placeholder first, a slow 1.03 zoom on hover, an ↗ chip for `href`. */
export function ImageContent({ item }: { item: ImageItem }) {
  const w = useWin();
  const [loaded, setLoaded] = useState(false);
  const probe = useCallback((el: HTMLImageElement | null) => {
    if (!el) return;
    if (el.complete && el.naturalWidth) setLoaded(true);
    // Decode ahead (off the main thread) while the window still waits in the folder: no decode on the first frame out.
    el.decode?.().then(() => setLoaded(true), () => {});
  }, []);
  const sizes = w.expanded ? "min(92vw, 1100px)" : `${Math.round(w.natural.w)}px`;
  return (
    <div className="md-media" data-loaded={loaded || w.renderImage ? "" : undefined}>
      {item.blurDataURL && <span className="md-blur" style={{ backgroundImage: `url("${item.blurDataURL}")` }} aria-hidden />}
      {w.renderImage ? (
        w.renderImage({ item, className: "md-img", sizes })
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- plain <img> so it runs anywhere; pass renderImage for next/image
        <img
          ref={probe}
          className="md-img"
          src={item.src}
          srcSet={item.srcSet}
          sizes={item.srcSet ? sizes : undefined}
          alt={item.alt}
          width={item.width}
          height={item.height}
          loading={w.eager || w.expanded ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
        />
      )}
      {item.href && (
        <a className="md-chip" href={item.href} target="_blank" rel="noopener noreferrer" tabIndex={w.active ? 0 : -1} aria-label={`Open ${item.title} in a new tab`}>
          <svg viewBox="0 0 12 12" aria-hidden>
            <path d="M4 3h5v5M9 3 3 9" />
          </svg>
        </a>
      )}
    </div>
  );
}
