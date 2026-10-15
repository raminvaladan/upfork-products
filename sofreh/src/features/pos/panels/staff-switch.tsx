"use client";

import { ArrowLeft, KeyRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { Keypad } from "@/components/domain/keypad";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { StaffMember } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useUi } from "@/store/ui";
import { registerStaff } from "../selectors";
import { usePosUi } from "../state";
import { useOperator } from "../use-pos";

/** Hand the register over: tap your face, enter your 4-digit PIN (wrong PIN shakes). */
export function StaffSwitch() {
  const t = useTranslations("pos.staff");
  const open = usePosUi((s) => s.panel === "staff");
  const set = usePosUi((s) => s.set);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && set({ panel: null })}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        {open ? <Switcher onDone={() => set({ panel: null })} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function Switcher({ onDone }: { onDone: () => void }) {
  const t = useTranslations("pos.staff");
  const l = useL();
  const fmt = useFormat();
  const op = useOperator();
  const staff = useDb((d) => d.staff);
  const roles = useDb((d) => d.roles);
  const timeclock = useDb((d) => d.timeclock);
  const people = useMemo(() => registerStaff({ staff, roles, timeclock }), [staff, roles, timeclock]);
  const setUi = useUi((s) => s.set);
  const [who, setWho] = useState<StaffMember | null>(null);
  const [pin, setPin] = useState("");
  const [shake, setShake] = useState(false);

  const enter = useCallback(
    (value: string) => {
      if (!who) return;
      setPin(value);
      if (value.length < 4) return;
      if (value === who.pin) {
        setUi({ staffId: who.id });
        toast.success(t("switched", { name: l.name(who) }));
        onDone();
      } else {
        setShake(true);
        window.setTimeout(() => {
          setShake(false);
          setPin("");
        }, 420);
      }
    },
    [who, setUi, t, l, onDone],
  );
  const onDigit = useCallback((d: string) => enter((pin + d).slice(0, 4)), [enter, pin]);
  const onBackspace = useCallback(() => setPin((p) => p.slice(0, -1)), []);

  if (!who)
    return (
      <div className="grid max-h-[60vh] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
        {people.map(({ staff: s, onShift }) => {
          const current = op.staff?.id === s.id;
          return (
            <button key={s.id} type="button" onClick={() => setWho(s)} className={cn("flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-colors hover:bg-muted", current && "border-transparent bg-accent ring-[1.5px] ring-primary-ink", !onShift && "opacity-60")}>
              <PersonAvatar name={s.name} seed={s.id} size="xl" />
              <span className="line-clamp-1 text-sm font-medium">{l.name(s)}</span>
              <span className="text-[11px] text-muted-foreground">{current ? t("current") : onShift ? l.t(roles[s.roleId]?.name) : l.t(roles[s.roleId]?.name)}</span>
              {onShift ? <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-success-ink"><span className="size-1.5 rounded-full bg-success" />{t("onShift")}</span> : null}
            </button>
          );
        })}
      </div>
    );

  return (
    <div className="mx-auto w-full max-w-xs space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon-xl" onClick={() => (setWho(null), setPin(""))} aria-label={t("back")}>
          <ArrowLeft className="rtl:-scale-x-100" />
        </Button>
        <PersonAvatar name={who.name} seed={who.id} size="lg" />
        <p className="min-w-0 flex-1 truncate font-semibold">{t("pin", { name: l.name(who) })}</p>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground" tabIndex={0} aria-label={t("demoPin", { pin: fmt.digits(who.pin) })}>
              <KeyRound className="size-4" />
            </span>
          </TooltipTrigger>
          <TooltipContent>{t("demoPin", { pin: fmt.digits(who.pin) })}</TooltipContent>
        </Tooltip>
      </div>
      <div className={cn("flex justify-center gap-4 py-2", shake && "animate-shake")} aria-live="polite">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("size-4 rounded-full border-2 border-foreground/30 transition-colors", pin.length > i && "border-foreground bg-foreground", shake && "border-destructive bg-destructive")} />
        ))}
      </div>
      {shake ? <p className="text-center text-sm text-destructive-ink" role="alert">{t("wrong")}</p> : null}
      <Keypad onDigit={onDigit} onBackspace={onBackspace} size="lg" />
    </div>
  );
}
