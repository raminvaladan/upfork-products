"use client";

import { BadgeCheck, CopyCheck, Download, Eye, Lock, Pencil, Plus, RotateCcw, Save, Trash2, type LucideIcon } from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Guard, useCan } from "@/components/domain/can";
import { confirmDialog } from "@/components/domain/confirm";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { actions, resourceGroups, specialPermissions } from "@/config/permissions";
import { useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Action, Resource, Role, SpecialPermission } from "@/mock/types";
import type { RoleGrants } from "@/store/actions/team";
import { useDb } from "@/store/hooks";

export function PermissionsView() {
  return (
    <Ready fallback={<Skeleton className="h-[34rem] w-full" />}>
      <Guard resource="roles">
        <Body />
      </Guard>
    </Ready>
  );
}

const ORDER = ["owner", "manager", "chef", "bartender", "cashier", "host", "waiter", "custom"];
const icons: Record<Action, LucideIcon> = { view: Eye, create: Plus, edit: Pencil, delete: Trash2, approve: BadgeCheck, export: Download };

const grantsOf = (r: Role): RoleGrants => ({ permissions: r.permissions, special: r.special });
const has = (g: RoleGrants, res: Resource, a: Action) => g.permissions[res]?.includes(a) ?? false;

function Body() {
  const t = useTranslations("team.permissions");
  const tt = useTranslations("team");
  const tp = useTranslations("data.permission");
  const l = useL();
  const { can } = useCan();
  const roles = useDb((d) => d.roles);
  const staff = useDb((d) => d.staff);
  const [focus] = useQueryState("role", parseAsString);
  const [edits, setEdits] = useState<Record<string, RoleGrants>>({});
  const list = useMemo(() => Object.values(roles).sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key) || a.name.en.localeCompare(b.name.en)), [roles]);
  const count = (id: string) => Object.values(staff).filter((s) => s.roleId === id).length;
  const editable = can("roles", "edit");
  const grants = (r: Role) => edits[r.id] ?? grantsOf(r);

  const changed = (r: Role, res: Resource, a: Action) => !!edits[r.id] && has(edits[r.id], res, a) !== has(grantsOf(r), res, a);
  const changedSpecial = (r: Role, p: SpecialPermission) => !!edits[r.id] && edits[r.id].special.includes(p) !== r.special.includes(p);
  const diff = useMemo(() => {
    let n = 0;
    const touched = new Set<string>();
    for (const [id, g] of Object.entries(edits)) {
      const r = roles[id];
      if (!r) continue;
      const before = grantsOf(r);
      const flips =
        resourceGroups.reduce((a, grp) => a + grp.resources.reduce((b, res) => b + actions.filter((x) => has(g, res.id, x) !== has(before, res.id, x)).length, 0), 0) +
        specialPermissions.filter((p) => g.special.includes(p.id) !== r.special.includes(p.id)).length;
      if (!flips) continue;
      n += flips;
      touched.add(id);
    }
    return { n, roles: touched };
  }, [edits, roles]);

  const toggle = (r: Role, res: Resource, a: Action) => {
    const g = grants(r);
    const cur = g.permissions[res] ?? [];
    let next = cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a];
    // Doing anything implies seeing it; taking away "view" takes the rest with it.
    if (a === "view" && !next.includes("view")) next = [];
    if (a !== "view" && next.length && !next.includes("view")) next = ["view", ...next];
    setEdits((e) => ({ ...e, [r.id]: { ...g, permissions: { ...g.permissions, [res]: actions.filter((x) => next.includes(x)) } } }));
  };
  const toggleRow = (r: Role, res: Resource) => {
    const g = grants(r);
    const all = (g.permissions[res]?.length ?? 0) === actions.length;
    setEdits((e) => ({ ...e, [r.id]: { ...g, permissions: { ...g.permissions, [res]: all ? [] : [...actions] } } }));
  };
  const toggleSpecial = (r: Role, p: SpecialPermission) => {
    const g = grants(r);
    setEdits((e) => ({ ...e, [r.id]: { ...g, special: g.special.includes(p) ? g.special.filter((x) => x !== p) : [...g.special, p] } }));
  };

  const save = async () => {
    const ok = await confirmDialog({ title: t("confirmTitle"), description: t("confirmBody", { count: diff.n, roles: diff.roles.size }), confirmLabel: t("save", { count: diff.n }) });
    if (!ok) return;
    try {
      await api.roles.savePermissions(Object.fromEntries([...diff.roles].map((id) => [id, edits[id]])));
      setEdits({});
      toast.success(t("saved"));
    } catch {
      toast.error(tt("failed"));
    }
  };

  const cell = "border-e border-b px-2 py-1.5";
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          editable ? (
            <>
              <CopyFrom roles={list} onCopy={(from, to) => setEdits((e) => ({ ...e, [to.id]: structuredClone(grantsOf(from)) }))} />
              {diff.n ? (
                <Button variant="ghost" onClick={() => setEdits({})}>
                  <RotateCcw />
                  {t("discard")}
                </Button>
              ) : null}
              <Button disabled={!diff.n} onClick={() => void save()}>
                <Save />
                {diff.n ? t("save", { count: diff.n }) : t("saved")}
              </Button>
            </>
          ) : null
        }
      />
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {actions.map((a) => {
            const I = icons[a];
            return (
              <li key={a} className="inline-flex items-center gap-1.5">
                <I className="size-3.5" />
                {tp(a)}
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">{t("viewAsHint")}</p>
      </div>

      <div className="max-h-[calc(100dvh-14rem)] overflow-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className={cn(cell, "sticky start-0 top-0 z-30 min-w-48 bg-card px-4 text-start text-xs font-semibold text-muted-foreground")}>{t("area")}</th>
              {list.map((r) => (
                <th key={r.id} className={cn(cell, "sticky top-0 z-20 min-w-[9.5rem] bg-card px-2 py-2.5 text-start align-bottom", focus === r.id && "bg-accent")}>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: r.color }} />
                    <span className="truncate text-sm font-semibold">{l.t(r.name)}</span>
                    {r.key === "owner" ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" tabIndex={0} aria-label={t("ownerLocked")} />
                        </TooltipTrigger>
                        <TooltipContent>{t("ownerLocked")}</TooltipContent>
                      </Tooltip>
                    ) : null}
                  </span>
                  <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground tabular-nums">{t("staffCount", { count: count(r.id) })}</span>
                  {diff.roles.has(r.id) ? <span className="mt-1 inline-block rounded bg-chip-warning px-1.5 text-[10px] font-semibold text-chip-warning-foreground">{t("unsaved")}</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {resourceGroups.map((g) => (
              <Group key={g.id} label={l.t(g.name)} span={list.length}>
                {g.resources.map((res) => (
                  <tr key={res.id} className="group/row">
                    <th scope="row" className={cn(cell, "sticky start-0 z-10 bg-card px-4 text-start font-medium group-hover/row:bg-muted")}>
                      {l.t(res.name)}
                    </th>
                    {list.map((r) => {
                      const locked = r.key === "owner" || !editable;
                      const gr = grants(r);
                      return (
                        <td key={r.id} className={cn(cell, "group-hover/row:bg-muted/50", focus === r.id && "bg-accent/40")}>
                          <div className="flex items-center gap-0.5" role="group" aria-label={`${l.t(res.name)} · ${l.t(r.name)}`}>
                            {actions.map((a) => {
                              const on = has(gr, res.id, a);
                              const I = icons[a];
                              return (
                                <button
                                  key={a}
                                  type="button"
                                  disabled={locked}
                                  aria-pressed={on}
                                  aria-label={`${tp(a)} — ${l.t(res.name)} — ${l.t(r.name)}`}
                                  title={tp(a)}
                                  onClick={() => toggle(r, res.id, a)}
                                  className={cn(
                                    "grid size-[1.375rem] place-items-center rounded-[5px] border transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed",
                                    on ? "border-transparent text-white" : "border-border text-muted-foreground/50 hover:border-foreground/40 hover:text-foreground",
                                    changed(r, res.id, a) && "ring-2 ring-warning ring-offset-1 ring-offset-card",
                                    locked && on && "opacity-70",
                                  )}
                                  style={on ? { backgroundColor: r.color } : undefined}
                                >
                                  <I className="size-3" strokeWidth={2.5} />
                                </button>
                              );
                            })}
                            {!locked ? (
                              <button type="button" onClick={() => toggleRow(r, res.id)} aria-label={t("toggleRow", { resource: l.t(res.name), role: l.t(r.name) })} title={t("toggleRow", { resource: l.t(res.name), role: l.t(r.name) })} className="ms-0.5 grid size-[1.375rem] place-items-center rounded-[5px] text-muted-foreground opacity-0 transition-opacity group-hover/row:opacity-100 hover:bg-muted focus-visible:opacity-100">
                                <CopyCheck className="size-3" />
                              </button>
                            ) : null}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Group>
            ))}
            <Group label={t("special")} hint={t("specialHint")} span={list.length}>
              {specialPermissions.map((p) => (
                <tr key={p.id} className="group/row">
                  <th scope="row" className={cn(cell, "sticky start-0 z-10 bg-card px-4 text-start font-medium group-hover/row:bg-muted")}>
                    <span className="block">{l.t(p.name)}</span>
                    <span className="block text-[11px] font-normal text-muted-foreground">{l.t(p.description)}</span>
                  </th>
                  {list.map((r) => {
                    const locked = r.key === "owner" || !editable;
                    const on = grants(r).special.includes(p.id);
                    return (
                      <td key={r.id} className={cn(cell, "group-hover/row:bg-muted/50", focus === r.id && "bg-accent/40")}>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={on}
                          disabled={locked}
                          aria-label={`${l.t(p.name)} — ${l.t(r.name)}`}
                          onClick={() => toggleSpecial(r, p.id)}
                          className={cn("relative h-5 w-9 rounded-full border transition-colors disabled:cursor-not-allowed", on ? "border-transparent" : "bg-muted", changedSpecial(r, p.id) && "ring-2 ring-warning ring-offset-1 ring-offset-card", locked && "opacity-70")}
                          style={on ? { backgroundColor: r.color } : undefined}
                        >
                          <span className={cn("absolute top-0.5 size-3.5 rounded-full bg-white shadow transition-[inset-inline-start]", on ? "start-[1.125rem]" : "start-0.5")} />
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </Group>
          </tbody>
        </table>
      </div>
    </>
  );
}

function Group({ label, hint, span, children }: { label: string; hint?: string; span: number; children: React.ReactNode }) {
  return (
    <>
      <tr>
        <th scope="rowgroup" className="sticky start-0 z-10 border-e border-b bg-muted px-4 py-1.5 text-start text-xs font-semibold tracking-wider whitespace-nowrap text-muted-foreground uppercase">
          {label}
        </th>
        <td colSpan={span} className="border-b bg-muted px-2 text-xs text-muted-foreground">
          {hint}
        </td>
      </tr>
      {children}
    </>
  );
}

function CopyFrom({ roles, onCopy }: { roles: Role[]; onCopy: (from: Role, to: Role) => void }) {
  const t = useTranslations("team.permissions");
  const l = useL();
  const editable = roles.filter((r) => r.key !== "owner");
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(editable[0]?.id ?? "");
  const [to, setTo] = useState(editable[1]?.id ?? "");
  const pick = (value: string, set: (v: string) => void, list: Role[], id: string) => (
    <Select value={value} onValueChange={set}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {list.map((r) => (
          <SelectItem key={r.id} value={r.id}>
            <span className="size-2 rounded-full" style={{ backgroundColor: r.color }} />
            {l.t(r.name)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
  const a = roles.find((r) => r.id === from);
  const b = roles.find((r) => r.id === to);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <CopyCheck />
          {t("copyFrom")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="cp-from">{t("copySource")}</Label>
          {pick(from, setFrom, roles, "cp-from")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cp-to">{t("copyTarget")}</Label>
          {pick(to, setTo, editable, "cp-to")}
        </div>
        <Button
          className="w-full"
          disabled={!a || !b || a.id === b.id}
          onClick={() => {
            if (!a || !b) return;
            onCopy(a, b);
            toast.success(t("copied", { from: l.t(a.name), to: l.t(b.name) }));
            setOpen(false);
          }}
        >
          {a && b ? t("copyInto", { from: l.t(a.name), to: l.t(b.name) }) : t("copyFrom")}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
