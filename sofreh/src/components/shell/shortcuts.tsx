"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { gotoShortcuts } from "@/config/nav";
import { site } from "@/config/site";
import { useRouter } from "@/i18n/navigation";
import { useUi } from "@/store/ui";
import { useDemoPanel, useOverlays } from "./demo-panel-store";

const typing = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
};

/** Global keys: ⌘K palette, ? cheat sheet, G then a letter to jump, ⌘\ sidebar, Shift+D demo panel, / search. */
export function GlobalShortcuts() {
  const router = useRouter();
  const set = useOverlays((s) => s.set);
  const toggleDemo = useDemoPanel((s) => s.setOpen);
  const gPressed = useRef<number>(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        set({ palette: !useOverlays.getState().palette });
        return;
      }
      if (mod && e.key === "\\") {
        e.preventDefault();
        const ui = useUi.getState();
        ui.set({ sidebarCollapsed: !ui.sidebarCollapsed });
        return;
      }
      if (typing(e) || mod || e.altKey) return;
      if (e.key === "?") {
        e.preventDefault();
        set({ shortcuts: true });
      } else if (e.key === "D" && e.shiftKey && site.demo.enabled) {
        e.preventDefault();
        toggleDemo(!useDemoPanel.getState().open);
      } else if (e.key === "/") {
        const search = document.querySelector<HTMLInputElement>("[data-page-search]");
        if (search) {
          e.preventDefault();
          search.focus();
        }
      } else if (e.key.toLowerCase() === "g" && !e.shiftKey) {
        gPressed.current = Date.now();
      } else if (Date.now() - gPressed.current < 1200) {
        const href = gotoShortcuts[e.key.toLowerCase()];
        gPressed.current = 0;
        if (href) {
          e.preventDefault();
          if (href === "/kds") window.open(`${window.location.pathname.split("/").slice(0, 2).join("/")}/kds`, "_blank");
          else router.push(href);
        }
      } else if (e.key.toLowerCase() === "n" && !e.shiftKey) {
        const create = document.querySelector<HTMLElement>("[data-page-new]");
        if (create) {
          e.preventDefault();
          create.click();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, set, toggleDemo]);
  return null;
}

export function ShortcutsDialog() {
  const t = useTranslations("shell.shortcuts");
  const tn = useTranslations("nav.items");
  const open = useOverlays((s) => s.shortcuts);
  const set = useOverlays((s) => s.set);
  const navKeys: Record<string, string> = { d: "dashboard", o: "orders", k: "kitchen", f: "floor", r: "reservations", m: "items", i: "stock", c: "customers" };
  const general: [string[], string][] = [
    [["⌘", "K"], t("palette")],
    [["?"], t("help")],
    [["/"], t("search")],
    [["N"], t("newItem")],
    [["⌘", "\\"], t("sidebar")],
    [["⇧", "D"], t("demoPanel")],
  ];
  return (
    <Dialog open={open} onOpenChange={(o) => set({ shortcuts: o })}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{t("title")}</DialogTitle>
          <DialogDescription className="sr-only">{t("title")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 sm:grid-cols-2">
          <section>
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("general")}</h3>
            <ul className="space-y-1.5">
              {general.map(([keys, label]) => (
                <li key={label} className="flex items-center justify-between gap-3 text-sm">
                  {label}
                  <span className="flex gap-1">{keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</span>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("navigation")}</h3>
            <ul className="space-y-1.5">
              {Object.entries(navKeys).map(([k, key]) => (
                <li key={k} className="flex items-center justify-between gap-3 text-sm">
                  {tn(key)}
                  <span className="flex gap-1"><Kbd>G</Kbd><Kbd>{k.toUpperCase()}</Kbd></span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
