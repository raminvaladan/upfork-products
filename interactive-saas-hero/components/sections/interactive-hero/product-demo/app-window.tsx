"use client";

import { Layers, SlidersHorizontal } from "lucide-react";
import { DemoProvider } from "./use-demo-store";
import { TitleBar } from "./title-bar";
import { OutlinePanel } from "./outline-panel";
import { Canvas } from "./canvas";
import { PropertiesPanel } from "./properties-panel";

export type AppWindowProps = {
  productName?: string;
  projectName?: string;
  enableTour?: boolean;
  enableCollaborators?: boolean;
};

/**
 * The product demo: a macOS-style window running a small working copy of the builder. Its height never
 * depends on its content: 16:10 on large screens, a fixed 560px below.
 */
export function AppWindow({ productName = "Nebula", projectName = "Aurora" }: AppWindowProps) {
  return (
    <DemoProvider productName={productName} projectName={projectName}>
      <div
        role="region"
        aria-label="Interactive product demo"
        dir="ltr"
        className="relative flex h-[560px] flex-col overflow-hidden rounded-2xl border border-(--ih-win-line) bg-(--ih-win) shadow-(--ih-win-shadow) backdrop-blur-xl lg:aspect-[16/10] lg:h-auto"
      >
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-linear-to-r from-transparent via-white/25 to-transparent" />
        <TitleBar />
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[52px_minmax(0,1fr)_232px] lg:grid-cols-[224px_minmax(0,1fr)_248px]">
          <div className="hidden min-h-0 md:contents lg:hidden">
            <OutlinePanel variant="rail" />
          </div>
          <div className="hidden min-h-0 lg:contents">
            <OutlinePanel />
          </div>
          <Canvas />
          <div className="hidden min-h-0 md:contents">
            <PropertiesPanel />
          </div>
        </div>
        {/* Small screens: the canvas alone, with the outline and properties one tap away. */}
        <div className="absolute end-3 bottom-3 flex gap-2 md:hidden">
          <button
            type="button"
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-(--ih-panel-line) bg-(--ih-panel) px-3 text-[11px] font-medium text-(--ih-panel-text) shadow-lg"
          >
            <Layers aria-hidden className="size-3.5" />
            Layers
          </button>
          <button
            type="button"
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-(--ih-panel-line) bg-(--ih-panel) px-3 text-[11px] font-medium text-(--ih-panel-text) shadow-lg"
          >
            <SlidersHorizontal aria-hidden className="size-3.5" />
            Properties
          </button>
        </div>
      </div>
    </DemoProvider>
  );
}
