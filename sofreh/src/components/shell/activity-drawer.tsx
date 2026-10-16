"use client";

import { History, Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { mutate } from "@/mock/api";
import { me, nowIso } from "@/store/actions/util";
import { useDb, useNow, useReady } from "@/store/hooks";
import { useOverlays } from "./demo-panel-store";

export function ActivityButton() {
  const t = useTranslations("shell.activity");
  const set = useOverlays((s) => s.set);
  return (
    <Button variant="ghost" size="icon" aria-label={t("title")} onClick={() => set({ activity: true })}>
      <History className="size-[18px]" />
    </Button>
  );
}

export function ActivityDrawer() {
  const t = useTranslations("shell.activity");
  const l = useL();
  const fmt = useFormat();
  const open = useOverlays((s) => s.activity);
  const set = useOverlays((s) => s.set);
  const ready = useReady();
  const now = useNow(30000);
  const audit = useDb((d) => d.audit);
  const staff = useDb((d) => d.staff);
  const [who, setWho] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const events = useMemo(() => (ready ? Object.values(audit).sort((a, b) => b.at.localeCompare(a.at)) : []), [audit, ready]);
  const actors = useMemo(() => [...new Set(events.map((e) => e.actorId))], [events]);
  const shown = who ? events.filter((e) => e.actorId === who) : events;

  const reply = (id: string) => {
    const text = draft[id]?.trim();
    if (!text) return;
    void mutate("audit.reply", (d) => {
      const e = d.audit[id];
      if (e) (e.replies ??= []).push({ by: me(), text, at: nowIso(d) });
    });
    setDraft((s) => ({ ...s, [id]: "" }));
  };

  return (
    <Sheet open={open} onOpenChange={(o) => set({ activity: o })}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="font-display text-xl">{t("title")}</SheetTitle>
          <SheetDescription>{t("subtitle")}</SheetDescription>
          <div className="mt-2 flex gap-1.5 overflow-x-auto no-scrollbar">
            <button type="button" onClick={() => setWho(null)} className={cn("h-7 shrink-0 rounded-full border px-3 text-xs font-medium", !who ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}>
              {t("filterAll")}
            </button>
            {actors.map((a) => {
              const s = staff[a];
              return (
                <button key={a} type="button" onClick={() => setWho(a)} className={cn("flex h-7 shrink-0 items-center gap-1.5 rounded-full border ps-1 pe-2.5 text-xs font-medium", who === a ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}>
                  {s ? <PersonAvatar name={s.name} seed={s.id} size="xs" /> : <span className="grid size-5 place-items-center rounded-full bg-muted text-[9px]">⚙</span>}
                  {s ? l.name(s).split(" ")[0] : "System"}
                </button>
              );
            })}
          </div>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1">
          <ol className="relative px-5 py-4">
            <span aria-hidden className="absolute inset-y-6 start-[33px] w-px bg-border" />
            {shown.map((e) => {
              const s = staff[e.actorId];
              return (
                <li key={e.id} className="relative flex gap-3 pb-5">
                  {s ? <PersonAvatar name={s.name} seed={s.id} size="sm" ring /> : <span className="z-[1] grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs ring-2 ring-card">⚙</span>}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug">
                      <span className="font-semibold">{s ? l.name(s).split(" ")[0] : l.fa ? "سیستم" : "System"}</span> {l.tn(e.text)}
                    </p>
                    {e.diff ? (
                      <p className="mt-1 flex flex-wrap gap-1.5 text-xs">
                        {Object.entries(e.diff).map(([k, [a, b]]) => (
                          <span key={k} className="rounded bg-muted px-1.5 py-0.5 font-mono">
                            {k}: <s className="opacity-60">{String(a)}</s> → {String(b)}
                          </span>
                        ))}
                      </p>
                    ) : null}
                    <p className="mt-0.5 text-xs text-muted-foreground">{now ? fmt.relative(e.at, now) : ""}</p>
                    {e.replies?.map((r, i) => (
                      <div key={i} className="mt-2 rounded-lg bg-muted/70 px-3 py-2 text-sm">
                        <span className="font-medium">{l.name(staff[r.by]).split(" ")[0]}</span> {r.text}
                      </div>
                    ))}
                    <form
                      className="mt-2 flex gap-1.5"
                      onSubmit={(ev) => {
                        ev.preventDefault();
                        reply(e.id);
                      }}
                    >
                      <Input value={draft[e.id] ?? ""} onChange={(ev) => setDraft((x) => ({ ...x, [e.id]: ev.target.value }))} placeholder={t("replyPlaceholder")} className="h-8 text-xs" aria-label={t("reply")} />
                      <Button size="icon-sm" variant="ghost" type="submit" aria-label={t("reply")} disabled={!draft[e.id]?.trim()}>
                        <Send className="rtl:-scale-x-100" />
                      </Button>
                    </form>
                  </div>
                </li>
              );
            })}
            {!shown.length ? <p className="py-10 text-center text-sm text-muted-foreground">{t("empty")}</p> : null}
          </ol>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
