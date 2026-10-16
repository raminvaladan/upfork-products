"use client";

import { Settings2, VolumeX } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { audioReady, chime, unlockAudio } from "@/features/kds/chime";
import { useBoardPrefs } from "./use-board-prefs";

/** Names on/off, privacy (first name + last initial) and the chime. Browsers need one tap before sound plays. */
export function BoardSettings() {
  const t = useTranslations("board.settings");
  const { names, privacy, sound, set } = useBoardPrefs();
  const [running, setRunning] = useState(false);
  useEffect(() => {
    const check = () => setRunning(audioReady());
    const id = window.setInterval(check, 2000);
    window.setTimeout(check, 0);
    return () => window.clearInterval(id);
  }, []);
  const enable = () =>
    void unlockAudio().then((ok) => {
      setRunning(ok);
      if (ok) chime("ready");
    });
  return (
    <div className="flex items-center gap-2">
      {sound && !running ? (
        <Button variant="outline" size="lg" className="rounded-full text-muted-foreground max-md:size-11 max-md:px-0" onClick={enable} aria-label={t("enableSound")}>
          <VolumeX />
          <span className="max-md:sr-only">{t("enableSound")}</span>
        </Button>
      ) : null}
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon-xl" className="text-muted-foreground" aria-label={t("title")}>
            <Settings2 />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 space-y-4">
          <p className="font-semibold">{t("title")}</p>
          <SwitchRow id="board-names" label={t("names")} hint={t("namesHint")} checked={names} onChange={(v) => set({ names: v })} />
          <SwitchRow id="board-privacy" label={t("privacy")} hint={t("privacyHint")} checked={privacy} disabled={!names} onChange={(v) => set({ privacy: v })} />
          <SwitchRow
            id="board-sound"
            label={t("sound")}
            hint={t("soundHint")}
            checked={sound}
            onChange={(v) => {
              set({ sound: v });
              if (v) enable();
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

function SwitchRow({ id, label, hint, checked, disabled, onChange }: { id: string; label: string; hint: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <Label htmlFor={id} className="flex-col items-start gap-1">
        <span>{label}</span>
        <span className="text-xs leading-snug font-normal text-muted-foreground">{hint}</span>
      </Label>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} className="mt-0.5" />
    </div>
  );
}
