"use client";

import { Diff, LogOut, Monitor, Smartphone, Tablet } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { SearchInput } from "@/components/data-table/toolbar";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { AuditEvent } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { Field, SaveBar, SettingsCard, SwitchRow, useDraft, useSection } from "../kit";

const KEYS = ["security"] as const;
const TYPES = ["order", "menu", "stock", "people", "money", "settings", "other"] as const;
type AuditType = (typeof TYPES)[number];
const PREFIX: Record<string, AuditType> = {
  order: "order", table: "order", pos: "order", discount: "order", reservation: "order", waitlist: "order", floor: "order",
  menu: "menu", recipe: "menu", item: "menu", category: "menu", combo: "menu", promotion: "menu",
  inventory: "stock", stock: "stock", po: "stock", waste: "stock",
  staff: "people", role: "people", schedule: "people", timeclock: "people", customer: "people", loyalty: "people", campaign: "people",
  payment: "money", invoice: "money", refund: "money", shift: "money",
  settings: "settings", branch: "settings", apikey: "settings", session: "settings",
};
const typeOf = (a: AuditEvent) => PREFIX[a.action.split(".")[0]] ?? "other";
const LOCK = [0, 5, 10, 15, 30];

export function SecuritySection() {
  const t = useTranslations("settings.security");
  const ts = useTranslations("settings");
  const fmt = useFormat();
  const l = useL();
  const { readOnly } = useSection();
  const now = useNow(60_000);
  const sessions = useDb((d) => d.settings.security.sessions);
  const { draft, update, dirty, reset } = useDraft(KEYS);
  const sec = draft.security;

  return (
    <>
      <SettingsCard title={t("signIn")} description={t("signInHint")}>
        <SwitchRow id="sec-2fa" label={t("twoFactor")} hint={t("twoFactorHint")} checked={sec.twoFactor} onChange={(v) => update((x) => void (x.security.twoFactor = v))} />
        <Field label={t("autoLock")}>
          <Select value={String(sec.autoLockMin)} onValueChange={(v) => update((x) => void (x.security.autoLockMin = Number(v)))}>
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOCK.map((m) => (
                <SelectItem key={m} value={String(m)}>
                  {m ? t("minutes", { count: fmt.integer(m) }) : t("never")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </SettingsCard>

      <SettingsCard title={t("sessions")} description={t("sessionsHint")} flush wide>
        <ul className="divide-y">
          {sessions.map((s) => {
            const Ico = /iPad|Tablet/.test(s.device) ? Tablet : /iPhone|Android/.test(s.device) ? Smartphone : Monitor;
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", s.current ? "bg-chip-success text-chip-success-foreground" : "bg-muted")}>
                  <Ico className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {l.t(s.place)}
                    {s.current ? <span className="rounded-full bg-chip-success px-2 py-0.5 text-[10.5px] font-semibold text-chip-success-foreground">{t("thisDevice")}</span> : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <span dir="ltr">{s.device}</span> · {l.t(s.location)} · {t("active", { time: fmt.relative(now - s.lastActiveMin * 60_000, now) })}
                  </p>
                </div>
                {!s.current && !readOnly ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      try {
                        await api.settings.revokeSession(s.id);
                        toast.success(t("revoked", { device: s.device }));
                      } catch {
                        toast.error(ts("failed"));
                      }
                    }}
                  >
                    <LogOut />
                    {t("revoke")}
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      </SettingsCard>

      <AuditLog />
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => draft} />
    </>
  );
}

function AuditLog() {
  const t = useTranslations("settings.security");
  const fmt = useFormat();
  const l = useL();
  const now = useNow(60_000);
  const audit = useDb((d) => d.audit);
  const staff = useDb((d) => d.staff);
  const [q, setQ] = useState("");
  const [actor, setActor] = useState("all");
  const [type, setType] = useState<AuditType | "all">("all");
  const [limit, setLimit] = useState(40);
  const [open, setOpen] = useState<AuditEvent | null>(null);
  const all = useMemo(() => Object.values(audit).sort((a, b) => b.at.localeCompare(a.at)), [audit]);
  const actors = useMemo(() => [...new Set(all.map((a) => a.actorId))].filter((id) => staff[id]), [all, staff]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((a) => (actor === "all" || a.actorId === actor) && (type === "all" || typeOf(a) === type) && (!needle || `${a.text.en} ${a.text.fa} ${a.target.label} ${a.action}`.toLowerCase().includes(needle)));
  }, [all, q, actor, type]);

  return (
    <SettingsCard title={t("audit")} description={t("auditHint")} flush wide>
      <div className="flex flex-wrap items-center gap-2 border-b px-5 py-3">
        <SearchInput value={q} onChange={setQ} placeholder={t("search")} className="w-full sm:w-64" />
        <Select value={actor} onValueChange={setActor}>
          <SelectTrigger className="h-9 w-48" aria-label={t("actor")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allActors")}</SelectItem>
            {actors.map((id) => (
              <SelectItem key={id} value={id}>
                <PersonAvatar name={staff[id].name} seed={id} size="xs" />
                {l.name(staff[id])}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={type} onValueChange={(v) => setType(v as AuditType | "all")}>
          <SelectTrigger className="h-9 w-40" aria-label={t("action")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allTypes")}</SelectItem>
            {TYPES.map((x) => (
              <SelectItem key={x} value={x}>
                {t(`types.${x}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="ms-auto text-xs text-muted-foreground tabular-nums">{fmt.integer(rows.length)}</span>
      </div>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-xs text-muted-foreground">
                <th className="px-5 py-2 text-start font-medium">{t("when")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("actor")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("action")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("target")}</th>
                <th className="w-px px-5 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.slice(0, limit).map((a) => (
                <tr key={a.id} className="hover:bg-muted/40">
                  <td className="px-5 py-2.5 whitespace-nowrap text-muted-foreground tabular-nums" title={fmt.dateTime(a.at)}>
                    {fmt.relative(a.at, now)}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <PersonAvatar name={staff[a.actorId]?.name ?? "?"} seed={a.actorId} size="xs" />
                      {l.name(staff[a.actorId]) || (a.actorId === "system" ? t("systemActor") : a.actorId)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="me-2 rounded bg-muted px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">{a.action}</span>
                    {l.tn(a.text)}
                  </td>
                  <td className="max-w-48 truncate px-3 py-2.5 text-muted-foreground">{a.target.label}</td>
                  <td className="px-5 py-2">
                    {a.diff ? (
                      <Button size="xs" variant="outline" onClick={() => setOpen(a)}>
                        <Diff />
                        {t("viewDiff")}
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > limit ? (
            <div className="border-t px-5 py-3 text-center">
              <Button variant="ghost" size="sm" onClick={() => setLimit((x) => x + 40)}>
                {t("showMore", { count: fmt.integer(Math.min(40, rows.length - limit)) })}
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t("empty")}</p>
      )}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("diffTitle")}</DialogTitle>
            <DialogDescription>{open ? `${l.t(open.text)} · ${fmt.dateTime(open.at)}` : null}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] space-y-3 overflow-y-auto">
            {open?.diff
              ? Object.entries(open.diff).map(([k, [before, after]]) => (
                  <div key={k}>
                    <p className="mb-1 font-mono text-xs font-semibold">{k}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <DiffBox label={t("before")} value={before} tone="before" />
                      <DiffBox label={t("after")} value={after} tone="after" />
                    </div>
                  </div>
                ))
              : null}
          </div>
        </DialogContent>
      </Dialog>
    </SettingsCard>
  );
}

function DiffBox({ label, value, tone }: { label: string; value: unknown; tone: "before" | "after" }) {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return (
    <div className={cn("overflow-hidden rounded-lg border", tone === "before" ? "border-destructive/30 bg-chip-danger/30" : "border-success/30 bg-chip-success/30")}>
      <p className="border-b px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">{label}</p>
      <pre className="max-h-56 overflow-auto px-2.5 py-2 font-mono text-[11px] leading-relaxed whitespace-pre-wrap" dir="ltr">
        {text ?? "—"}
      </pre>
    </div>
  );
}
