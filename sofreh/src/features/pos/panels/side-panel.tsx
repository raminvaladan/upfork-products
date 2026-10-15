"use client";

import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { usePosUi, type Panel } from "../state";

/** An end-side drawer of the register (held orders, QR inbox, recent orders). */
export function SidePanel({ id, title, description, children, icon }: { id: Exclude<Panel, null>; title: string; description: string; children: ReactNode; icon?: ReactNode }) {
  const open = usePosUi((s) => s.panel === id);
  const set = usePosUi((s) => s.set);
  return (
    <Sheet open={open} onOpenChange={(o) => !o && set({ panel: null })}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b px-5 py-4 pe-14">
          <SheetTitle className="flex items-center gap-2 text-lg">
            {icon}
            {title}
          </SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
