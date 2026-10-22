"use client";

import "./demo.css";
import type * as React from "react";
import { DuetSidebar } from "@/components/duet-sidebar";
import { ControlDock } from "./control-dock";
import { CrimsonBloom } from "./crimson-bloom";
import { useGoKeys } from "./go-keys";
import { DemoSettings } from "./settings";
import { useDemoState } from "./use-demo";

/**
 * The reference composition: the dock alone on the crimson bloom; pressing the mark unfurls the panel. A small dock of
 * options sets the sidebar's real props (theme, tint, pinned, search, window dots, RTL, new uploads).
 */
export function Showcase({ options = true, children }: { options?: boolean; children?: React.ReactNode }) {
  const demo = useDemoState();
  const shown = demo.shown;
  useGoKeys(demo.setValue);
  return (
    <div className="playtide fixed inset-0 overflow-hidden" dir={demo.dir} lang={demo.lang}>
      <CrimsonBloom className="absolute inset-0" theme={shown} tint={demo.tintHex} />
      <DuetSidebar brand={{ name: "Playtide" }} {...demo.props} items={demo.props.items!} theme="auto" settings={<DemoSettings demo={demo} />} />
      {options ? <ControlDock demo={demo} /> : null}
      {children}
    </div>
  );
}
