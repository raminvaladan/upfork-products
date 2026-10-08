"use client";

import type { ElementType, ReactNode } from "react";
import { useGazeTarget } from "./useGazeTarget";

/** Wraps server-rendered content in an element the Commander looks at on hover, focus or tap. */
export function GazeTarget({
  as: Tag = "div",
  name,
  className,
  children,
}: {
  as?: ElementType;
  name: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useGazeTarget<HTMLElement>(name);
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
