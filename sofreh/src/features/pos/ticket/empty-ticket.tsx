"use client";

import { useTranslations } from "next-intl";
import { GirihPattern } from "@/components/brand/logo";
import { Illustration } from "@/components/media/illustration";
import { Kbd, KbdGroup } from "@/components/ui/kbd";

/** The empty ticket: the tray, one sentence, and the shortcuts that make the register fast. */
export function EmptyTicket() {
  const t = useTranslations("pos.ticket");
  const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
  const rows: [string, string[]][] = [
    [t("shortcut.search"), ["/"]],
    [t("shortcut.categories"), ["1–9"]],
    [t("shortcut.send"), [mod, "↵"]],
    [t("shortcut.charge"), [mod, "P"]],
    [t("shortcut.hold"), [mod, "H"]],
    [t("shortcut.close"), ["Esc"]],
  ];
  return (
    <div className="relative isolate flex h-full flex-col items-center justify-center overflow-hidden px-6 py-8 text-center">
      <GirihPattern className="absolute inset-0 -z-10 text-foreground" opacity={0.045} id="ticket-girih" />
      <Illustration name="empty-tray" size={132} />
      <h3 className="mt-2 font-display text-xl font-semibold">{t("empty.title")}</h3>
      <p className="mt-1 max-w-64 text-sm text-muted-foreground">{t("empty.body")}</p>
      <div className="mt-5 hidden w-full max-w-64 lg:block">
        <p className="mb-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{t("empty.shortcuts")}</p>
        <dl className="space-y-1.5 text-start text-xs">
          {rows.map(([label, keys]) => (
            <div key={label} className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd>
                <KbdGroup dir="ltr">
                  {keys.map((k) => (
                    <Kbd key={k} className="bg-card shadow-xs ring-1 ring-border">
                      {k}
                    </Kbd>
                  ))}
                </KbdGroup>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
