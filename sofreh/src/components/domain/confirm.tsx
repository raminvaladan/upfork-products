"use client";

/**
 * One confirmation dialog for the whole app, opened imperatively:
 *   if (await confirmDialog({ title: "Void this line?", destructive: true, pin: true })) { … }
 * Optional manager PIN (with the demo PIN shown as a hint) and typed confirmation for the dangerous ones.
 */
import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { create } from "zustand";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { getDb } from "@/store/db";
import { Keypad } from "./keypad";

export type ConfirmOptions = {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** Ask for a manager's PIN (any active owner or manager). */
  pin?: boolean;
  /** The user must type this word to confirm. */
  typed?: string;
};

type State = {
  opts: ConfirmOptions | null;
  resolve: ((ok: { ok: boolean; approvedBy?: string }) => void) | null;
  seq: number;
};
const useConfirmStore = create<State>(() => ({ opts: null, resolve: null, seq: 0 }));

export function confirmDialog(opts: ConfirmOptions): Promise<boolean> {
  return confirmWithPin(opts).then((r) => r.ok);
}

/** Like confirmDialog, but also tells who approved (the manager whose PIN was entered). */
export function confirmWithPin(opts: ConfirmOptions): Promise<{ ok: boolean; approvedBy?: string }> {
  return new Promise((resolve) => useConfirmStore.setState((s) => ({ opts, resolve, seq: s.seq + 1 })));
}

const managerPin = () => {
  const db = getDb();
  return Object.values(db.staff ?? {}).filter(
    (s) => s.status === "active" && (s.roleId === "role-manager" || s.roleId === "role-owner"),
  );
};

export function ConfirmHost() {
  const { opts, seq } = useConfirmStore();
  return (
    <AlertDialog open={!!opts} onOpenChange={(o) => !o && closeConfirm(false)}>
      {opts ? <ConfirmBody key={seq} opts={opts} /> : null}
    </AlertDialog>
  );
}

function closeConfirm(ok: boolean, approvedBy?: string) {
  useConfirmStore.getState().resolve?.({ ok, approvedBy });
  useConfirmStore.setState({ opts: null, resolve: null });
}

function ConfirmBody({ opts }: { opts: ConfirmOptions }) {
  const t = useTranslations("common");
  const [typed, setTyped] = useState("");
  const [pin, setPin] = useState("");
  const [shake, setShake] = useState(false);
  const open = true;

  const close = closeConfirm;

  const managers = open && opts?.pin ? managerPin() : [];
  const tryPin = (value: string) => {
    setPin(value);
    if (value.length < 4) return;
    const who = managers.find((m) => m.pin === value);
    if (who) close(true, who.id);
    else {
      setShake(true);
      setTimeout(() => {
        setShake(false);
        setPin("");
      }, 420);
    }
  };

  const typedOk = !opts?.typed || typed.trim().toLowerCase() === opts.typed.toLowerCase();

  return (
    <AlertDialogContent className="sm:max-w-md">
      <AlertDialogHeader>
        <AlertDialogTitle>{opts?.title}</AlertDialogTitle>
        {opts?.description ? <AlertDialogDescription>{opts.description}</AlertDialogDescription> : null}
      </AlertDialogHeader>
      {opts?.typed ? (
        <Input
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={opts.typed}
          aria-label={opts.typed}
        />
      ) : null}
      {opts?.pin ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <ShieldCheck className="text-primary-ink size-4" />
            {t("demo.managerPin")}
          </div>
          <div className={cn("flex justify-center gap-3", shake && "animate-shake")} aria-live="polite">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={cn(
                  "border-foreground/30 size-3.5 rounded-full border-2 transition-colors",
                  pin.length > i && "border-foreground bg-foreground",
                )}
              />
            ))}
          </div>
          <Keypad
            onDigit={(d) => tryPin((pin + d).slice(0, 4))}
            onBackspace={() => setPin(pin.slice(0, -1))}
            size="sm"
          />
          <p className="text-muted-foreground text-center text-xs">
            {t("demo.managerPinHint", { pin: managers[0]?.pin ?? "1234" })}
          </p>
        </div>
      ) : null}
      <AlertDialogFooter>
        <AlertDialogCancel>{opts?.cancelLabel ?? t("actions.cancel")}</AlertDialogCancel>
        {!opts?.pin ? (
          <Button
            variant={opts?.destructive ? "destructive" : "default"}
            disabled={!typedOk}
            onClick={() => close(true)}
          >
            {opts?.confirmLabel ?? t("actions.confirm")}
          </Button>
        ) : null}
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
