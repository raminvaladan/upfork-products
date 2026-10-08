"use client";

import type { CSSProperties, ElementType, PointerEvent, ReactNode } from "react";

/**
 * Sets --cx/--cy (the pointer, relative to the element) as it moves, for rings and glows that light up under the
 * pointer. Only this element's own paint changes.
 */
export function Spotlight({
  as: Tag = "div",
  className,
  style,
  children,
}: {
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--cx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--cy", `${e.clientY - r.top}px`);
  };
  return (
    <Tag className={className} style={style} onPointerMove={onPointerMove}>
      {children}
    </Tag>
  );
}
