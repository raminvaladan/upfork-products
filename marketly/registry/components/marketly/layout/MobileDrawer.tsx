"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, User } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/marketly/ui/sheet";
import { Switch } from "@/components/marketly/ui/switch";
import { Icon, type IconName } from "@/components/marketly/ui/Icon";
import { header } from "@/lib/marketly/data/copy";
import { languages, nav, type NavItem } from "@/lib/marketly/data/nav";
import { cn } from "@/lib/utils";
import { useTheme } from "./ThemeProvider";

const itemIcons: IconName[] = ["shield", "users", "globe", "star", "more"];
const row = "flex h-12 w-full items-center gap-3 px-5 text-body text-fg-primary no-underline transition-colors hover:bg-row-hover";

type Panel = { kind: "root" } | { kind: "item"; item: NavItem } | { kind: "lang" };

/** The full-screen menu below the lg breakpoint: top-level rows push sub-panels that slide in from the end side. */
export function MobileDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [panel, setPanel] = useState<Panel>({ kind: "root" });
  const [lang, setLang] = useState(languages[0]);
  const { theme, setTheme } = useTheme();

  function close() {
    onOpenChange(false);
    setPanel({ kind: "root" });
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setPanel({ kind: "root" });
      }}
    >
      <SheetContent side="right" className="gap-0 overflow-y-auto bg-elevated p-0 text-fg-primary data-[side=right]:w-full data-[side=right]:sm:max-w-full">
        <SheetTitle className="sr-only">{header.menu}</SheetTitle>
        <div className="h-16" />
        {panel.kind === "root" && (
          <nav aria-label={header.menu} className="animate-in fade-in-0 duration-150">
            <ul>
              {nav.map((item, i) => (
                <li key={item.label}>
                  <button type="button" onClick={() => setPanel({ kind: "item", item })} className={row}>
                    <Icon name={itemIcons[i]} size={22} />
                    <span className="flex-1 text-start">{item.label}</span>
                    <ChevronRight aria-hidden className="size-5 text-fg-secondary" />
                  </button>
                </li>
              ))}
            </ul>
            <Divider />
            <label className={cn(row, "cursor-pointer justify-between")}>
              <span>{header.darkTheme}</span>
              <Switch checked={theme === "dark"} onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")} aria-label={header.darkTheme} />
            </label>
            <button type="button" onClick={() => setPanel({ kind: "lang" })} className={row}>
              <span className="flex-1 text-start">{header.languageLabel}</span>
              <span className="text-fg-secondary">{lang}</span>
              <ChevronRight aria-hidden className="size-5 text-fg-secondary" />
            </button>
            <Divider />
            <Link href="/signin" onClick={close} className={cn(row, "font-medium text-link hover:text-link")}>
              <User aria-hidden className="size-5" strokeWidth={1.75} />
              {header.signIn}
            </Link>
          </nav>
        )}

        {panel.kind === "item" && (
          <div className="animate-in slide-in-from-right-8 fade-in-0 duration-200">
            <BackRow onClick={() => setPanel({ kind: "root" })} label={panel.item.label} />
            {panel.item.sections.map((section, i) => (
              <div key={i}>
                {section.label && <div className="px-5 pt-5 pb-1 text-label uppercase text-fg-secondary">{section.label}</div>}
                <ul>
                  {section.rows.map((r) => (
                    <li key={r.label}>
                      <Link href={r.href} onClick={close} className={row}>
                        {r.icon && <Icon name={r.icon} size={20} />}
                        <span className="flex flex-1 flex-col">
                          <span>{r.label}</span>
                          {r.sub && <span className="text-legal text-fg-secondary">{r.sub}</span>}
                        </span>
                      </Link>
                      {r.children && (
                        <ul className="pb-1">
                          {r.children.map((c) => (
                            <li key={c.label}>
                              <Link href={c.href} onClick={close} className={cn(row, "h-10 ps-[52px] text-meta text-fg-secondary")}>{c.label}</Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {panel.item.featuredBrokers && (
              <div>
                <div className="px-5 pt-5 pb-1 text-label uppercase text-fg-secondary">{panel.item.featuredBrokers.label}</div>
                <ul>
                  {panel.item.featuredBrokers.brokers.map((b) => (
                    <li key={b.name}>
                      <Link href="/brokers" onClick={close} className={row}>
                        <span className="inline-flex size-7 items-center justify-center rounded-md text-legal font-bold text-white" style={{ background: b.logo.bg }} aria-hidden>{b.logo.text}</span>
                        <span className="flex-1">{b.name}</span>
                        <span className="text-meta text-fg-secondary tnum">{b.rating.toFixed(1)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {panel.kind === "lang" && (
          <div className="animate-in slide-in-from-right-8 fade-in-0 duration-200">
            <BackRow onClick={() => setPanel({ kind: "root" })} label={header.languageLabel} />
            <ul role="listbox" aria-label={header.languageLabel}>
              {languages.map((l) => (
                <li key={l} role="option" aria-selected={l === lang}>
                  <button type="button" onClick={() => { setLang(l); setPanel({ kind: "root" }); }} className={cn(row, "h-11", l === lang && "font-semibold")}>{l}</button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function BackRow({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} className={cn(row, "font-semibold")}>
      <ChevronLeft aria-hidden className="size-5" />
      <span>{header.back}</span>
      <span className="ms-auto text-fg-secondary">{label}</span>
    </button>
  );
}

function Divider() {
  return <div role="separator" className="mx-5 my-2 h-px bg-border-divider" />;
}
