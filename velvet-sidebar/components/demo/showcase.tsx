"use client";

import * as React from "react";
import { VelvetSidebar, type VelvetNotification } from "@/components/velvet-sidebar";
import { ControlDock, type DockState } from "./control-dock";
import { baseNotifications, extraNotifications, profiles, search, sections } from "./data";
import "./demo.css";
import { faBrand, faLabels, toPersian } from "./fa";
import { SilkBackdrop } from "./silk-backdrop";
import { applyDemoTheme, useAmbientTheme, useStoredDemoTheme, type DemoTheme } from "./use-demo-theme";

/**
 * The reference composition: the sidebar floating over dark silk, with a small dock to try every option.
 * `themeSwitch` adds Light / System / Dark to the dock (the local demo pages); otherwise it follows the page.
 */
export function Showcase({ themeSwitch = false, links }: { themeSwitch?: boolean; links?: { href: string; label: string }[] }) {
  const ambient = useAmbientTheme();
  const choice = useStoredDemoTheme();
  const [state, setState] = React.useState<DockState>({ accent: "crimson", collapsed: false, docked: false, rtl: false, peek: false });
  const [notes, setNotes] = React.useState<VelvetNotification[]>(baseNotifications);
  const [listCount, setListCount] = React.useState(7);
  const [value, setValue] = React.useState("home");
  const extra = React.useRef(0);

  const liveSections = React.useMemo(() => {
    const withCount = sections.map((s) => ({
      ...s,
      items: s.items.map((i) => (i.id === "list" ? { ...i, badge: listCount } : i)),
    }));
    return state.rtl ? toPersian(withCount) : withCount;
  }, [listCount, state.rtl]);

  const notify = () => {
    const next = extraNotifications[extra.current % extraNotifications.length];
    extra.current += 1;
    setNotes((prev) => [{ ...next, id: `x${extra.current}` }, ...prev]);
    setListCount((c) => c + 1);
  };

  return (
    <main className="kinora relative min-h-svh overflow-hidden" dir={state.rtl ? "rtl" : "ltr"}>
      <SilkBackdrop theme={ambient} className="absolute inset-0" />
      <div
        className={
          state.docked
            ? "relative z-10 flex min-h-svh"
            : "relative z-10 flex min-h-svh items-center px-5 py-6 sm:ps-[max(24px,calc(30vw-144px))]"
        }
      >
        <VelvetSidebar
          key={state.docked ? "docked" : "floating"}
          brand={state.rtl ? faBrand : { name: "Kinora", monogram: "K" }}
          sections={liveSections}
          value={value}
          onValueChange={setValue}
          collapsed={state.collapsed}
          onCollapsedChange={(c) => setState((s) => ({ ...s, collapsed: c }))}
          profiles={profiles}
          defaultProfileId="dorian"
          notifications={notes}
          search={search}
          accent={state.accent}
          theme="auto"
          placement={state.docked ? "docked" : "floating"}
          peekOnHover={state.peek}
          labels={state.rtl ? faLabels : undefined}
          onLogout={() => new Promise<void>((r) => setTimeout(r, 900))}
          onManageProfiles={() => {}}
        />
      </div>
      <ControlDock
        theme={themeSwitch ? choice : undefined}
        onTheme={
          themeSwitch
            ? (t: DemoTheme) => applyDemoTheme(t)
            : undefined
        }
        state={state}
        onChange={(s) => setState((prev) => ({ ...prev, ...s }))}
        onNotify={notify}
        links={links}
      />
    </main>
  );
}
