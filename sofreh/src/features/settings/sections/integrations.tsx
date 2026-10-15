"use client";

import { Check, Copy, Eye, EyeOff, KeyRound, Plus, Send, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { confirmDialog } from "@/components/domain/confirm";
import { StatusChip } from "@/components/domain/status-chip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import { useDb } from "@/store/hooks";
import { SaveBar, SettingsCard, useDraft, useSection } from "../kit";

const KEYS = ["integrations", "webhooks"] as const;
const APPS = [
  { id: "delivery-a", mono: "DA", color: "#D9762B" },
  { id: "delivery-b", mono: "DB", color: "#C8414F" },
  { id: "accounting", mono: "AX", color: "#3F62C4" },
  { id: "payments-gateway", mono: "OP", color: "#3A9462" },
  { id: "sms-gateway", mono: "SM", color: "#8656A0" },
] as const;
const EVENTS = ["order.created", "order.paid", "order.cancelled", "reservation.created", "reservation.cancelled", "stock.low", "review.created"];

export function IntegrationsSection() {
  const t = useTranslations("settings.integrations");
  const ts = useTranslations("settings");
  const fmt = useFormat();
  const { readOnly } = useSection();
  const keys = useDb((d) => d.settings.apiKeys);
  const { draft, update, dirty, reset } = useDraft(KEYS);
  const [shown, setShown] = useState<string | null>(null);
  const [url, setUrl] = useState("https://");
  const [keyName, setKeyName] = useState("");
  const [created, setCreated] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const validUrl = /^https:\/\/[^\s/]+\.[^\s]+$/.test(url);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("copied"));
      return true;
    } catch {
      return false;
    }
  };

  return (
    <>
      <SettingsCard title={t("apps")} description={t("appsHint")} flush wide>
        <ul className="grid gap-px bg-border sm:grid-cols-2">
          {APPS.map((a) => {
            const on = !!draft.integrations[a.id];
            return (
              <li key={a.id} className="flex items-start gap-3 bg-card p-5 sm:odd:last:col-span-2">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl font-display text-sm font-bold text-white shadow-sm" style={{ backgroundColor: a.color }}>
                  {a.mono}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {t(`list.${a.id}.name`)}
                    {on ? (
                      <StatusChip tone="success" icon={Check} size="sm">
                        {t("connected")}
                      </StatusChip>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{t(`list.${a.id}.description`)}</p>
                </div>
                <Button size="sm" variant={on ? "outline" : "default"} onClick={() => update((x) => void (x.integrations[a.id] = !on))}>
                  {on ? t("disconnect") : t("connect")}
                </Button>
              </li>
            );
          })}
        </ul>
      </SettingsCard>

      <SettingsCard title={t("webhooks")} description={t("webhooksHint")} flush wide>
        <ul className="divide-y">
          {draft.webhooks.map((w, i) => (
            <li key={w.id} className="space-y-2.5 px-5 py-4">
              <div className="flex flex-wrap items-center gap-3">
                <code className="min-w-0 flex-1 truncate rounded-md bg-muted px-2 py-1 text-[0.8125rem]" dir="ltr">
                  {w.url}
                </code>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  {t("active")}
                  <Switch checked={w.active} onCheckedChange={(v) => update((x) => void (x.webhooks[i].active = v))} />
                </label>
                <Button size="sm" variant="outline" disabled={!w.active} onClick={() => toast.success(t("testOk", { ms: fmt.integer(120 + Math.round(Math.random() * 180)) }))}>
                  <Send />
                  {t("sendTest")}
                </Button>
                <Button size="icon-sm" variant="ghost" onClick={() => update((x) => void x.webhooks.splice(i, 1))} aria-label={t("revoke")}>
                  <Trash2 />
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="me-1 text-xs text-muted-foreground">{t("events")}:</span>
                {EVENTS.map((e) => {
                  const on = w.events.includes(e);
                  return (
                    <button
                      key={e}
                      type="button"
                      aria-pressed={on}
                      onClick={() => update((x) => void (x.webhooks[i].events = on ? w.events.filter((y) => y !== e) : [...w.events, e]))}
                      className={cn("rounded-md border px-1.5 py-0.5 font-mono text-[11px] transition-colors", on ? "border-primary/40 bg-primary/15 text-primary-ink" : "border-dashed text-muted-foreground hover:bg-muted")}
                    >
                      {e}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">{t("secret")}:</span>
                <code className="font-mono" dir="ltr">
                  {shown === w.id ? w.secret : `${w.secret.slice(0, 6)}${"•".repeat(10)}`}
                </code>
                <Button size="icon-xs" variant="ghost" onClick={() => setShown(shown === w.id ? null : w.id)} aria-label={shown === w.id ? t("hide") : t("reveal")}>
                  {shown === w.id ? <EyeOff /> : <Eye />}
                </Button>
                <Button size="icon-xs" variant="ghost" onClick={() => void copy(w.secret)} aria-label={t("copy")}>
                  <Copy />
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {!readOnly ? (
          <form
            className="flex flex-wrap items-center gap-2 border-t px-5 py-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!validUrl) return;
              const secret = `whsec_${Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => x.toString(16).padStart(2, "0")).join("")}`;
              update((x) => void x.webhooks.push({ id: `wh-${Date.now().toString(36)}`, url, events: ["order.created", "order.paid"], secret, active: true }));
              setUrl("https://");
            }}
          >
            <Input value={url} onChange={(e) => setUrl(e.target.value)} dir="ltr" className="h-8 min-w-60 flex-1 font-mono text-[0.8125rem]" aria-label={t("url")} aria-invalid={url.length > 8 && !validUrl} />
            <Button type="submit" size="sm" variant="outline" disabled={!validUrl}>
              <Plus />
              {t("addWebhook")}
            </Button>
            {url.length > 8 && !validUrl ? <p className="w-full text-xs text-destructive-ink">{t("invalidUrl")}</p> : null}
          </form>
        ) : null}
      </SettingsCard>

      <SettingsCard title={t("keys")} description={t("keysHint")} flush wide>
        <ul className="divide-y">
          {keys.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
                <KeyRound className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{k.name}</p>
                <p className="text-xs text-muted-foreground">{t("created", { date: fmt.date(k.createdAt, "medium") })}</p>
              </div>
              <code className="rounded-md bg-muted px-2 py-1 font-mono text-xs" dir="ltr">
                sk_live_••••••••{k.last4}
              </code>
              {!readOnly ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive-ink"
                  onClick={async () => {
                    if (!(await confirmDialog({ title: t("revokeTitle", { name: k.name }), description: t("revokeBody"), destructive: true, confirmLabel: t("revoke") }))) return;
                    try {
                      await api.settings.revokeKey(k.id);
                      toast.success(t("revoked"));
                    } catch {
                      toast.error(ts("failed"));
                    }
                  }}
                >
                  {t("revoke")}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
        {!readOnly ? (
          <form
            className="flex flex-wrap items-center gap-2 border-t px-5 py-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!keyName.trim()) return;
              try {
                setCreated(await api.settings.createKey(keyName.trim()));
                setKeyName("");
                setCopied(false);
              } catch {
                toast.error(ts("failed"));
              }
            }}
          >
            <Input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder={t("keyName")} className="h-8 max-w-64" aria-label={t("keyName")} />
            <Button type="submit" size="sm" variant="outline" disabled={!keyName.trim()}>
              <Plus />
              {t("createKey")}
            </Button>
          </form>
        ) : null}
      </SettingsCard>

      <Dialog open={!!created} onOpenChange={(o) => !o && setCreated(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("keyTitle")}</DialogTitle>
            <DialogDescription>{t("keyBody")}</DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 rounded-lg border bg-muted/50 p-2">
            <code className="min-w-0 flex-1 truncate px-1 font-mono text-sm" dir="ltr">
              {created}
            </code>
            <Button size="sm" variant="outline" onClick={async () => setCopied(await copy(created ?? ""))}>
              {copied ? <Check /> : <Copy />}
              {copied ? t("copied") : t("copy")}
            </Button>
          </div>
          <DialogFooter>
            <Button onClick={() => setCreated(null)}>{t("done")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => draft} />
    </>
  );
}
