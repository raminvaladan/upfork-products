"use client";

import { produce, type Draft } from "immer";
import { RotateCcw, Save } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useCan } from "@/components/domain/can";
import { confirmDialog } from "@/components/domain/confirm";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useFormat } from "@/hooks/use-format";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Settings } from "@/mock/types";
import { useDb } from "@/store/hooks";

/* ───────────── Draft + save bar ───────────── */

type Picked<K extends keyof Settings> = Pick<Settings, K>;

/**
 * A section edits a copy of some settings keys. Saving sends one patch (one audit entry); the sticky bar
 * appears while the copy differs, and leaving the page asks first.
 */
export function useDraft<K extends keyof Settings>(keys: readonly K[]) {
  const settings = useDb((d) => d.settings);
  const base = useMemo(() => Object.fromEntries(keys.map((k) => [k, settings[k]])) as Picked<K>, [settings, keys]);
  const [draft, setDraft] = useState<Picked<K>>(base);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(base), [draft, base]);
  const set = useCallback(<T extends K>(k: T, v: Settings[T]) => setDraft((d) => ({ ...d, [k]: v })), []);
  const update = useCallback((fn: (d: Draft<Picked<K>>) => void) => setDraft((d) => produce(d, fn)), []);
  const reset = useCallback(() => setDraft(base), [base]);
  return { draft, set, update, dirty, reset, base };
}

const SectionCtx = createContext<{ name: { en: string; fa: string }; readOnly: boolean }>({ name: { en: "", fa: "" }, readOnly: false });
export const SectionProvider = SectionCtx.Provider;
export const useSection = () => useContext(SectionCtx);

/** The sticky Discard / Save bar. Ctrl/⌘ S saves. */
export function SaveBar({ dirty, onDiscard, patch, onSaved, extra, sla }: { dirty: boolean; onDiscard: () => void; patch: () => Partial<Settings>; onSaved?: () => void; extra?: ReactNode; sla?: () => Record<string, { warn: number; late: number }> }) {
  const t = useTranslations("settings.saveBar");
  const tt = useTranslations("settings");
  const { name, readOnly } = useSection();
  const [busy, setBusy] = useState(false);
  const save = useCallback(async () => {
    if (!dirty || busy) return;
    setBusy(true);
    try {
      await api.settings.save(patch(), name, sla?.());
      toast.success(t("saved"));
      onSaved?.();
    } catch {
      toast.error(tt("failed"));
    } finally {
      setBusy(false);
    }
  }, [dirty, busy, patch, name, t, tt, onSaved, sla]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && dirty) {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, save]);
  useLeaveGuard(dirty);
  return (
    <AnimatePresence>
      {dirty && !readOnly ? (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
          className="sticky bottom-4 z-30 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-foreground px-4 py-3 text-background shadow-xl"
          role="region"
          aria-label={t("unsaved")}
        >
          <p className="flex items-center gap-2 text-sm font-medium">
            <span className="size-2 animate-pulse rounded-full bg-primary" />
            {t("unsaved")}
            {extra}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" className="text-background hover:bg-background/10 hover:text-background" onClick={onDiscard}>
              <RotateCcw />
              {t("discard")}
            </Button>
            <Button onClick={() => void save()} disabled={busy}>
              <Save />
              {t("save")}
            </Button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/** While `dirty`, closing the tab warns and in-app links ask before leaving. */
export function useLeaveGuard(dirty: boolean) {
  const t = useTranslations("settings.saveBar");
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      void confirmDialog({ title: t("leaveTitle"), description: t("leaveBody"), confirmLabel: t("leave"), cancelLabel: t("stay"), destructive: true }).then((ok) => {
        if (!ok) return;
        const path = url.pathname.replace(/^\/(en|fa)(?=\/|$)/, "") || "/";
        router.push(`${path}${url.search}`);
      });
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, router, pathname, t]);
}

/* ───────────── Layout primitives ───────────── */

/**
 * Title and description in a narrow start column, the fields in a card on the end side — on wide screens. Below
 * that (and for `wide` cards: tables, matrices, the log) the title sits above the card.
 */
export function SettingsCard({ title, description, children, actions, flush, wide, className }: { title: ReactNode; description?: ReactNode; children: ReactNode; actions?: ReactNode; flush?: boolean; wide?: boolean; className?: string }) {
  const { readOnly } = useSection();
  return (
    <section className={cn("grid gap-4 border-b py-7 first:pt-2 last:border-b-0", !wide && "2xl:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] 2xl:gap-10", className)}>
      <div className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-3", !wide && "2xl:block")}>
        <div className="max-w-xl">
          <h2 className="font-display text-lg font-semibold rtl:font-bold">{title}</h2>
          {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className={cn("flex flex-wrap gap-2", !wide && "2xl:mt-3")}>{actions}</div> : null}
      </div>
      <fieldset disabled={readOnly} className={cn("min-w-0 rounded-2xl border bg-card shadow-xs", !flush && "space-y-5 p-5")}>
        {children}
      </fieldset>
    </section>
  );
}

export function Field({ label, hint, htmlFor, children, className, error }: { label: ReactNode; hint?: ReactNode; htmlFor?: string; children: ReactNode; className?: string; error?: ReactNode }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive-ink">{error}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function SwitchRow({ label, hint, checked, onChange, id, className }: { label: ReactNode; hint?: ReactNode; checked: boolean; onChange: (v: boolean) => void; id: string; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-sm font-medium">{label}</span>
        {hint ? <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span> : null}
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} className="mt-0.5" />
    </div>
  );
}

/** A themed time picker in 15- or 30-minute steps. "24:00"+ means after midnight. */
export function TimeSelect({ value, onChange, id, step = 15, from = 0, to = 26 * 60, className, invalid }: { value: string; onChange: (v: string) => void; id?: string; step?: number; from?: number; to?: number; className?: string; invalid?: boolean }) {
  const fmt = useFormat();
  const slots = useMemo(() => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step), [from, to, step]);
  const toKey = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const keyMin = (k: string) => {
    const [h, m] = k.split(":").map(Number);
    return h * 60 + m;
  };
  // "00:30" after an evening opening is shown in the after-midnight part of the list.
  const current = slots.find((m) => toKey(m) === value) ?? keyMin(value);
  return (
    <Select value={String(current)} onValueChange={(v) => onChange(toKey(Number(v)))}>
      <SelectTrigger id={id} className={cn("w-full tabular-nums", className)} aria-invalid={invalid}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {slots.map((m) => (
          <SelectItem key={m} value={String(m)} className="tabular-nums">
            {fmt.time(new Date(2026, 0, 1, 0, m))}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Small labelled read-only value, for derived figures beside the inputs. */
export function Stat({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="rounded-xl bg-muted/50 px-3 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}

/** Settings are read-only for roles that can see but not change them. */
export function useReadOnly() {
  const { can } = useCan();
  return !can("settings", "edit");
}
