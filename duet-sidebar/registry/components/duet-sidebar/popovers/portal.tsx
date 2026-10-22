"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { DuetContext } from "../context";
import { useIsClient } from "../hooks/use-controllable";

/** Tooltips, popovers and listboxes render here, outside the slabs, with the sidebar's theme, tint and direction. */
export function DuetPortal({ children }: { children: React.ReactNode }) {
  const ctx = React.useContext(DuetContext);
  const client = useIsClient();
  if (!client) return null;
  const theme = ctx ? (ctx.resolved ?? ctx.theme) : "auto";
  return createPortal(
    <div className="duet-portal" data-duet-theme={theme} data-tint={ctx?.portal.tint} style={ctx?.portal.style} dir={ctx?.dir}>
      {children}
    </div>,
    document.body,
  );
}
