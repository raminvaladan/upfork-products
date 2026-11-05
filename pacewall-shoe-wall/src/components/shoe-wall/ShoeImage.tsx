"use client";
/* eslint-disable @next/next/no-img-element -- A plain <img> by default, so this installs in any project. */

import { useLayoutEffect, useRef, type ReactNode, type SyntheticEvent } from "react";
import type { RenderImageProps, ShoePhoto } from "./types";

type Props = {
  photo: ShoePhoto;
  sizes: string;
  index: number;
  eager: boolean;
  high: boolean;
  renderImage?: (p: RenderImageProps) => ReactNode;
  className?: string;
};

function ready(img: HTMLImageElement, how: "now" | "fade") {
  if (!img.dataset.ready) img.dataset.ready = how;
}

/** The shoe's picture. A first-screen picture is marked ready from the server so LCP never waits for hydration. */
export function ShoeImage({ photo, sizes, index, eager, high, renderImage, className = "pw-img" }: Props) {
  const box = useRef<HTMLSpanElement>(null);

  // A picture that finished before hydration has already fired its load event.
  useLayoutEffect(() => {
    const img = box.current?.querySelector("img");
    if (!img?.complete) return;
    if (img.naturalWidth > 0) ready(img, "now");
    else img.dataset.error = "";
  }, []);

  const onLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.dataset.ready) return;
    (img.decode ? img.decode() : Promise.resolve()).then(
      () => ready(img, "fade"),
      () => ready(img, "fade"),
    );
  };
  const onError = (e: SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.dataset.error = "";
  };

  const common = {
    src: photo.src,
    srcSet: photo.srcSet,
    sizes,
    alt: photo.alt,
    width: photo.width,
    height: photo.height,
    loading: eager ? ("eager" as const) : ("lazy" as const),
    fetchPriority: high ? ("high" as const) : ("auto" as const),
    decoding: "async" as const,
    draggable: false,
    className,
    onLoad,
    onError,
  };

  return (
    <span ref={box} style={{ display: "contents" }}>
      {photo.lqip ? (
        <span
          className="pw-lq"
          aria-hidden
          style={{ backgroundImage: `url("${photo.lqip}")`, "--pw-ratio": `${photo.width} / ${photo.height}` } as React.CSSProperties}
        />
      ) : null}
      {renderImage ? (
        renderImage(common)
      ) : photo.avifSrcSet ? (
        <picture style={{ display: "contents" }}>
          <source type="image/avif" srcSet={photo.avifSrcSet} sizes={sizes} />
          <img {...common} alt={photo.alt} data-ready={eager ? "now" : undefined} style={{ "--pw-i": index } as React.CSSProperties} />
        </picture>
      ) : (
        <img {...common} alt={photo.alt} data-ready={eager ? "now" : undefined} style={{ "--pw-i": index } as React.CSSProperties} />
      )}
    </span>
  );
}
