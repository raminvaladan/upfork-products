"use client";

import * as React from "react";
import type { VelvetLabels } from "./types";

export type PopoverId = "profiles" | "notifications" | "search" | "logout";

export type VelvetContextValue = {
  labels: VelvetLabels;
  brandName: string;
  /** The rail is showing (collapsed and not peeking, never in the drawer). */
  collapsed: boolean;
  mode: "frame" | "drawer";
  /** The physical edge facing the page: popovers, flyouts and tooltips open past it. */
  edge: "left" | "right";
  dir: "ltr" | "rtl";
  reduced: boolean;
  shellRef: React.RefObject<HTMLElement | null>;
  /** The glass element, read when a layer is placed (never while rendering). */
  getShell: () => HTMLElement | null;
  /** Theme + accent for anything rendered outside the sidebar (popovers live in a portal). */
  portal: { theme: "light" | "dark" | "auto"; style: React.CSSProperties };
  announce: (message: string) => void;
  popover: PopoverId | null;
  setPopover: (id: PopoverId | null) => void;
};

export const VelvetContext = React.createContext<VelvetContextValue | null>(null);

export function useVelvet(): VelvetContextValue {
  const ctx = React.useContext(VelvetContext);
  if (!ctx) throw new Error("Velvet Sidebar parts must be rendered inside <VelvetSidebar>.");
  return ctx;
}
