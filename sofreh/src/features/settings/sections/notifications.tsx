"use client";

import { Bell, Mail, MessageSquareText, Smartphone, Volume2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { kindIcon, toneClass } from "@/components/shell/notification-actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { NotificationKind } from "@/mock/types";
import { SaveBar, SettingsCard, SwitchRow, useDraft, useSection } from "../kit";

const KEYS = ["notifications", "sounds"] as const;
const CHANNELS = [
  { id: "inApp", icon: Bell },
  { id: "email", icon: Mail },
  { id: "sms", icon: MessageSquareText },
  { id: "push", icon: Smartphone },
] as const;
type Ch = (typeof CHANNELS)[number]["id"];

/** A two-note chime, made on the spot (no audio files). */
export function playChime() {
  try {
    const ctx = new AudioContext();
    const at = ctx.currentTime;
    [880, 1318.5].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0, at + i * 0.14);
      g.gain.linearRampToValueAtTime(0.18, at + i * 0.14 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, at + i * 0.14 + 0.6);
      o.connect(g).connect(ctx.destination);
      o.start(at + i * 0.14);
      o.stop(at + i * 0.14 + 0.62);
    });
    window.setTimeout(() => void ctx.close(), 1200);
  } catch {
    /* no audio on this device */
  }
}

export function NotificationsSection() {
  const t = useTranslations("settings.notifications");
  const { readOnly } = useSection();
  const { draft, update, set, dirty, reset } = useDraft(KEYS);
  const events = Object.keys(draft.notifications) as NotificationKind[];
  const column = (c: Ch) => events.every((e) => draft.notifications[e][c]);

  return (
    <>
      <SettingsCard title={t("matrix")} description={t("matrixHint")} flush wide>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="border-b">
                <th className="px-5 py-3 text-start text-xs font-medium text-muted-foreground">{t("event")}</th>
                {CHANNELS.map((c) => (
                  <th key={c.id} className="w-28 px-2 py-2.5 text-center">
                    <span className="flex flex-col items-center gap-1">
                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                        <c.icon className="size-3.5 text-muted-foreground" />
                        {t(`channel.${c.id}`)}
                      </span>
                      <button
                        type="button"
                        disabled={readOnly}
                        className="text-[11px] font-normal text-primary-ink hover:underline disabled:pointer-events-none"
                        onClick={() =>
                          update((x) => {
                            const on = !column(c.id);
                            for (const e of events) x.notifications[e][c.id] = on;
                          })
                        }
                      >
                        {column(c.id) ? t("none") : t("all")}
                      </button>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {events.map((e) => {
                const meta = kindIcon[e];
                return (
                  <tr key={e} className="hover:bg-muted/40">
                    <td className="px-5 py-2.5">
                      <span className="flex items-center gap-3">
                        <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", toneClass[meta.tone])}>
                          <meta.icon className="size-4" />
                        </span>
                        <span className="font-medium">{t(`events.${e as "order_late"}`)}</span>
                      </span>
                    </td>
                    {CHANNELS.map((c) => (
                      <td key={c.id} className="px-2 py-2.5 text-center">
                        <Checkbox checked={draft.notifications[e][c.id]} onCheckedChange={(v) => update((x) => void (x.notifications[e][c.id] = v === true))} aria-label={`${t(`events.${e as "order_late"}`)} — ${t(`channel.${c.id}`)}`} className="size-5" />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SettingsCard>

      <SettingsCard title={t("sounds")} description={t("soundsHint")}>
        <SwitchRow id="nt-sound" label={t("soundsOn")} checked={draft.sounds} onChange={(v) => set("sounds", v)} />
        <Button variant="outline" size="sm" onClick={playChime}>
          <Volume2 />
          {t("play")}
        </Button>
      </SettingsCard>
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => draft} />
    </>
  );
}
