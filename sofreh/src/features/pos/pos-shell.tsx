"use client";

import type { ReactNode } from "react";
import { DemoPanel } from "@/components/shell/demo-panel";

/** Full-height, no-scroll frame for the register. The demo panel (Shift + D) stays available; the POS draws its own offline banner. */
export function PosShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-svh flex-col overflow-hidden bg-background text-foreground" data-pos>
      {children}
      <DemoPanel offlineBanner={false} />
    </div>
  );
}
