"use client";

import { Copy, MoreHorizontal, Pencil, Plus, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Guard, useCan } from "@/components/domain/can";
import { AvatarStack } from "@/components/domain/person-avatar";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { actions, resourceGroups } from "@/config/permissions";
import { useFormat, useL } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Role } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb } from "@/store/hooks";

export function RolesView() {
  return (
    <Ready fallback={<Skeleton className="h-[30rem] w-full" />}>
      <Guard resource="roles">
        <Body />
      </Guard>
    </Ready>
  );
}

const ORDER = ["owner", "manager", "chef", "bartender", "cashier", "host", "waiter", "custom"];
export const LANDINGS = ["dashboard", "pos", "kds", "floor", "reservations", "orders"] as const;
const COLORS = ["#C9831A", "#3F62C4", "#3A9462", "#1E97A5", "#8656A0", "#C8414F", "#D9762B", "#5B6B7A"];

/** Share of the actions a role holds in each group of areas (0–1). */
export function coverage(role: Role) {
  return resourceGroups.map((g) => {
    const total = g.resources.length * actions.length;
    const held = g.resources.reduce((a, r) => a + (role.permissions[r.id]?.length ?? 0), 0);
    return { group: g, share: total ? held / total : 0 };
  });
}

type Editing = { role?: Role } | null;

function Body() {
  const t = useTranslations("team.roles");
  const { can } = useCan();
  const roles = useDb((d) => d.roles);
  const staff = useDb((d) => d.staff);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);
  const list = useMemo(() => Object.values(roles).sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key) || a.name.en.localeCompare(b.name.en)), [roles]);
  const members = (id: string) => Object.values(staff).filter((s) => s.roleId === id);

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/team/permissions">
                <ShieldCheck />
                {t("permissions")}
              </Link>
            </Button>
            {can("roles", "create") ? (
              <Button onClick={() => setEditing({})}>
                <Plus />
                {t("create")}
              </Button>
            ) : null}
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {list.map((r) => (
          <RoleCard key={r.id} role={r} people={members(r.id)} onEdit={() => setEditing({ role: r })} onDelete={() => setDeleting(r)} />
        ))}
        {can("roles", "create") ? (
          <button
            type="button"
            onClick={() => setEditing({})}
            className="group grid min-h-64 place-items-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors hover:border-primary/60 hover:bg-accent/30 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span>
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-muted transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Plus className="size-5" />
              </span>
              <span className="mt-3 block font-display text-lg font-semibold">{t("create")}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{t("createHint")}</span>
            </span>
          </button>
        ) : null}
      </div>
      <RoleDialog editing={editing} onClose={() => setEditing(null)} />
      <DeleteDialog role={deleting} count={deleting ? members(deleting.id).length : 0} onClose={() => setDeleting(null)} />
    </>
  );
}

function RoleCard({ role: r, people, onEdit, onDelete }: { role: Role; people: { id: string; name: string }[]; onEdit: () => void; onDelete: () => void }) {
  const t = useTranslations("team.roles");
  const l = useL();
  const fmt = useFormat();
  const tt = useTranslations("team");
  const { can } = useCan();
  const router = useRouter();
  const bars = coverage(r);
  const landing = r.landing.replace("/", "") as (typeof LANDINGS)[number];
  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-xs">
      <span aria-hidden className="absolute inset-x-0 top-0 h-20 opacity-[0.13]" style={{ background: `linear-gradient(180deg, ${r.color}, transparent)` }} />
      <div className="relative flex items-start gap-3 p-5 pb-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-sm" style={{ backgroundColor: r.color }}>
          <ShieldCheck className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-xl leading-tight font-semibold rtl:font-bold">{l.t(r.name)}</h2>
          <span className={cn("mt-1 inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-semibold tracking-wide uppercase", r.system ? "bg-muted text-muted-foreground" : "bg-chip-plum text-chip-plum-foreground")}>{r.system ? t("system") : t("custom")}</span>
        </div>
        {can("roles", "edit") ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={l.t(r.name)}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {!r.system ? (
                <DropdownMenuItem onSelect={onEdit}>
                  <Pencil />
                  {t("edit")}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onSelect={() => router.push(`/team/permissions?role=${r.id}`)}>
                <ShieldCheck />
                {t("permissions")}
              </DropdownMenuItem>
              {can("roles", "create") ? (
                <DropdownMenuItem
                  onSelect={async () => {
                    try {
                      const id = await api.roles.duplicate(r.id);
                      toast.success(t("duplicated", { name: l.t(getDb().roles[id]?.name) }));
                    } catch {
                      toast.error(tt("failed"));
                    }
                  }}
                >
                  <Copy />
                  {t("duplicate")}
                </DropdownMenuItem>
              ) : null}
              {!r.system && can("roles", "delete") ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                    <Trash2 />
                    {t("delete")}
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      <p className="relative line-clamp-2 min-h-10 px-5 text-sm text-muted-foreground">{l.t(r.description)}</p>
      <div className="mt-4 flex items-center justify-between gap-2 px-5">
        {people.length ? <AvatarStack people={people} max={5} /> : <span className="h-7" />}
        <span className="text-sm font-medium tabular-nums">{t("members", { count: people.length })}</span>
      </div>
      <div className="mt-4 space-y-1.5 px-5">
        <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{t("coverage")}</p>
        {bars.map(({ group, share }) => (
          <div key={group.id} className="flex items-center gap-2 text-xs">
            <span className="w-20 shrink-0 truncate text-muted-foreground">{l.t(group.name)}</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full transition-[width]" style={{ width: `${share * 100}%`, backgroundColor: r.color }} />
            </span>
            <span className="w-9 shrink-0 text-end text-muted-foreground tabular-nums">{fmt.percent(share)}</span>
          </div>
        ))}
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 border-t px-5 py-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="size-3.5" />
          {t("special", { count: r.special.length })}
        </span>
        <span>{t("opens", { page: LANDINGS.includes(landing) ? t(`landing.${landing}`) : r.landing })}</span>
      </div>
    </article>
  );
}

function RoleDialog({ editing, onClose }: { editing: Editing; onClose: () => void }) {
  return (
    <Dialog open={!!editing} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">{editing ? <RoleForm key={editing.role?.id ?? "new"} role={editing.role} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function RoleForm({ role, onClose }: { role?: Role; onClose: () => void }) {
  const t = useTranslations("team.roles");
  const td = useTranslations("team.roles.dialog");
  const tt = useTranslations("team");
  const l = useL();
  const roles = useDb((d) => d.roles);
  const [name, setName] = useState(role?.name.en ?? "");
  const [nameFa, setNameFa] = useState(role?.name.fa ?? "");
  const [description, setDescription] = useState(role ? l.t(role.description) : "");
  const [color, setColor] = useState(role?.color ?? COLORS[5]);
  const [copyFrom, setCopyFrom] = useState("role-waiter");
  const [landing, setLanding] = useState<string>(role?.landing.replace("/", "") ?? "dashboard");
  const [tried, setTried] = useState(false);
  const invalid = !name.trim();

  const save = async () => {
    setTried(true);
    if (invalid) return;
    const desc = { en: description.trim(), fa: description.trim() };
    const input = { name: { en: name.trim(), fa: nameFa.trim() || name.trim() }, description: role ? { ...role.description, [l.locale]: description.trim() } : desc, color, landing: `/${landing}` };
    try {
      if (role) {
        await api.roles.update(role.id, input);
        toast.success(td("updated"));
      } else {
        await api.roles.create({ ...input, copyFrom: copyFrom === "blank" ? undefined : copyFrom });
        toast.success(td("created", { name: l.fa ? input.name.fa : input.name.en }));
      }
      onClose();
    } catch {
      toast.error(tt("failed"));
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{role ? td("titleEdit", { name: l.t(role.name) }) : td("titleNew")}</DialogTitle>
        <DialogDescription>{t("createHint")}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="rl-name">{td("name")}</Label>
          <Input id="rl-name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={tried && invalid} autoFocus />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rl-fa">{td("nameFa")}</Label>
          <Input id="rl-fa" value={nameFa} onChange={(e) => setNameFa(e.target.value)} dir="rtl" lang="fa" />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="rl-desc">{td("description")}</Label>
          <Textarea id="rl-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>{td("color")}</Label>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={td("color")}>
            {COLORS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={c} onClick={() => setColor(c)} className={cn("size-8 rounded-full ring-offset-2 ring-offset-background transition-shadow", color === c && "ring-2 ring-foreground")} style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
        {!role ? (
          <div className="space-y-1.5">
            <Label>{td("copyFrom")}</Label>
            <Select value={copyFrom} onValueChange={setCopyFrom}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="blank">{td("blank")}</SelectItem>
                {Object.values(roles).map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    <span className="size-2 rounded-full" style={{ backgroundColor: r.color }} />
                    {l.t(r.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
        <div className={cn("space-y-1.5", role && "sm:col-span-2")}>
          <Label>{td("landing")}</Label>
          <Select value={landing} onValueChange={setLanding}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANDINGS.map((x) => (
                <SelectItem key={x} value={x}>
                  {t(`landing.${x}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <DialogFooter>
        <Button onClick={() => void save()}>{role ? td("saveEdit") : td("save")}</Button>
      </DialogFooter>
    </>
  );
}

function DeleteDialog({ role, count, onClose }: { role: Role | null; count: number; onClose: () => void }) {
  return (
    <Dialog open={!!role} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">{role ? <DeleteForm key={role.id} role={role} count={count} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function DeleteForm({ role, count, onClose }: { role: Role; count: number; onClose: () => void }) {
  const t = useTranslations("team.roles.deleteDialog");
  const tt = useTranslations("team");
  const l = useL();
  const roles = useDb((d) => d.roles);
  const [to, setTo] = useState("role-waiter");
  const [typed, setTyped] = useState("");
  const name = l.t(role.name);
  const ok = typed.trim().toLowerCase() === name.toLowerCase();
  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("title", { name })}</DialogTitle>
        <DialogDescription>{t("body", { count })}</DialogDescription>
      </DialogHeader>
      {count ? (
        <div className="space-y-1.5">
          <Label>{t("moveTo")}</Label>
          <Select value={to} onValueChange={setTo}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.values(roles)
                .filter((r) => r.id !== role.id && r.key !== "owner")
                .map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    <span className="size-2 rounded-full" style={{ backgroundColor: r.color }} />
                    {l.t(r.name)}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      <div className="space-y-1.5">
        <Label htmlFor="rl-typed">{t("typeToConfirm", { name })}</Label>
        <Input id="rl-typed" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
      </div>
      <DialogFooter>
        <Button
          variant="destructive"
          disabled={!ok}
          onClick={async () => {
            try {
              await api.roles.remove(role.id, to);
              toast.success(t("deleted", { name }));
              onClose();
            } catch {
              toast.error(tt("failed"));
            }
          }}
        >
          <Trash2 />
          {t("confirm")}
        </Button>
      </DialogFooter>
    </>
  );
}
