"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { AlertTriangle, Download, Megaphone, Plus, Tag, UserPlus } from "lucide-react";
import { parseAsArrayOf, parseAsBoolean, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import { ColumnsMenu, ExportButton, SearchInput } from "@/components/data-table/toolbar";
import { Guard, useCan } from "@/components/domain/can";
import { NoResults } from "@/components/domain/empty-state";
import { FilterPopover } from "@/components/domain/filter-popover";
import { Money } from "@/components/domain/money";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useFormat, useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import { api } from "@/mock/api";
import type { Customer, Tier } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { CustomerForm } from "./customer-form";
import { TierBadge, useTagLabel } from "./guest-bits";
import { inSegment, SEGMENTS, summaries, type Summary } from "./lib";

const TIERS: Tier[] = ["bronze", "silver", "gold", "saffron"];

export function CustomersView() {
  return (
    <Ready fallback={<Skeleton className="h-[30rem] w-full" />}>
      <Guard resource="customers">
        <Body />
      </Guard>
    </Ready>
  );
}

type Row = { c: Customer; s?: Summary };

function Body() {
  const t = useTranslations("guests.customers");
  const tg = useTranslations("guests");
  const fmt = useFormat();
  const l = useL();
  const router = useRouter();
  const { can } = useCan();
  const tagLabel = useTagLabel();
  const now = useNow(60_000);
  const history = useHistory(true);
  const [q, set] = useQueryStates(
    {
      seg: parseAsStringLiteral(SEGMENTS).withDefault("all"),
      q: parseAsString.withDefault(""),
      tier: parseAsArrayOf(parseAsStringLiteral(TIERS)).withDefault([]),
      tag: parseAsArrayOf(parseAsString).withDefault([]),
      allergy: parseAsBoolean.withDefault(false),
      new: parseAsString,
    },
    { history: "replace", scroll: false },
  );
  const customers = useDb((d) => d.customers);
  const orders = useDb((d) => d.orders);
  const reservations = useDb((d) => d.reservations);
  const stats = useMemo(() => summaries(orders, reservations), [orders, reservations]);
  const all = useMemo<Row[]>(() => Object.values(customers).map((c) => ({ c, s: stats.get(c.id) })), [customers, stats]);
  const counts = useMemo(() => Object.fromEntries(SEGMENTS.map((s) => [s, all.filter((r) => inSegment(r.c, r.s, s, now)).length])), [all, now]);
  const tags = useMemo(() => [...new Set(all.flatMap((r) => r.c.tags))].sort(), [all]);
  const rows = useMemo(() => {
    const needle = q.q.trim().toLowerCase().replace(/\s/g, "");
    return all.filter(
      (r) =>
        inSegment(r.c, r.s, q.seg, now) &&
        (!q.tier.length || q.tier.includes(r.c.tier)) &&
        (!q.tag.length || q.tag.some((x) => r.c.tags.includes(x))) &&
        (!q.allergy || r.c.allergies.length > 0) &&
        (!needle || `${r.c.name} ${r.c.nameFa} ${r.c.phone} ${r.c.email ?? ""}`.toLowerCase().replace(/\s/g, "").includes(needle)),
    );
  }, [all, q.seg, q.q, q.tier, q.tag, q.allergy, now]);
  const [campaign, setCampaign] = useState<Customer[] | null>(null);

  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        id: "guest",
        accessorFn: (r) => l.name(r.c),
        header: t("columns.guest"),
        meta: { label: t("columns.guest"), csv: (r) => r.c.name },
        cell: ({ row: { original: r } }) => (
          <span className="flex min-w-0 items-center gap-3">
            <PersonAvatar name={r.c.name} seed={r.c.id} />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 truncate font-medium">
                {l.name(r.c)}
                {r.c.allergies.length ? <AlertTriangle className="size-3.5 shrink-0 text-warning" aria-label="allergy" /> : null}
              </span>
              <span className="block truncate text-[11px] text-muted-foreground">{l.fa ? r.c.name : r.c.nameFa}</span>
            </span>
          </span>
        ),
      },
      {
        id: "contact",
        accessorFn: (r) => r.c.phone,
        header: t("columns.contact"),
        meta: { label: t("columns.contact"), csv: (r) => `${r.c.phone} ${r.c.email ?? ""}` },
        cell: ({ row: { original: r } }) => (
          <span className="flex flex-col leading-tight" dir="ltr">
            <span className="text-[0.8125rem] tabular-nums rtl:text-end">{fmt.digits(r.c.phone)}</span>
            {r.c.email ? <span className="truncate text-[11px] text-muted-foreground rtl:text-end">{r.c.email}</span> : null}
          </span>
        ),
      },
      { id: "tier", accessorFn: (r) => TIERS.indexOf(r.c.tier), header: t("columns.tier"), meta: { label: t("columns.tier"), csv: (r) => r.c.tier }, cell: ({ row: { original: r } }) => <TierBadge tier={r.c.tier} /> },
      { id: "points", accessorFn: (r) => r.c.points, header: t("columns.points"), meta: { label: t("columns.points"), align: "end" }, cell: ({ row: { original: r } }) => <span className="tabular-nums">{fmt.integer(r.c.points)}</span> },
      { id: "visits", accessorFn: (r) => r.s?.visits ?? 0, header: t("columns.visits"), meta: { label: t("columns.visits"), align: "end" }, cell: ({ row: { original: r } }) => <span className="font-medium tabular-nums">{fmt.integer(r.s?.visits ?? 0)}</span> },
      { id: "spent", accessorFn: (r) => r.s?.spent ?? 0, header: t("columns.spent"), meta: { label: t("columns.spent"), align: "end", csv: (r) => fmt.moneyNumber(r.s?.spent ?? 0) }, cell: ({ row: { original: r } }) => <Money value={r.s?.spent ?? 0} className="font-semibold" /> },
      { id: "avg", accessorFn: (r) => r.s?.avg ?? 0, header: t("columns.avg"), meta: { label: t("columns.avg"), align: "end", csv: (r) => fmt.moneyNumber(r.s?.avg ?? 0) }, cell: ({ row: { original: r } }) => <Money value={r.s?.avg ?? 0} className="text-[0.8125rem] text-muted-foreground" /> },
      { id: "last", accessorFn: (r) => r.s?.last ?? "", header: t("columns.last"), meta: { label: t("columns.last"), csv: (r) => r.s?.last ?? "" }, cell: ({ row: { original: r } }) => <span className="text-[0.8125rem] whitespace-nowrap text-muted-foreground">{r.s?.last ? fmt.relative(r.s.last, now) : t("never")}</span> },
      {
        id: "tags",
        enableSorting: false,
        header: t("columns.tags"),
        meta: { label: t("columns.tags"), csv: (r) => r.c.tags.join(", ") },
        cell: ({ row: { original: r } }) => (
          <span className="flex max-w-48 flex-wrap gap-1">
            {r.c.tags.slice(0, 3).map((x) => (
              <span key={x} className="rounded-full bg-muted px-2 py-0.5 text-[11px]">
                {tagLabel(x)}
              </span>
            ))}
          </span>
        ),
      },
    ],
    [t, fmt, l, now, tagLabel],
  );

  const loading = history !== "ready";
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          can("customers", "create") ? (
            <Button onClick={() => void set({ new: "1" })}>
              <UserPlus />
              {t("add")}
            </Button>
          ) : null
        }
      >
        <div className="-mx-1 overflow-x-auto px-1">
          <Tabs value={q.seg} onValueChange={(v) => void set({ seg: v as (typeof SEGMENTS)[number] })}>
            <TabsList>
              {SEGMENTS.map((s) => (
                <TabsTrigger key={s} value={s} className="gap-1.5 px-3" title={s === "atRisk" || s === "regulars" ? t(`segmentHint.${s}`) : undefined}>
                  {t(`segments.${s}`)}
                  <span className="text-muted-foreground tabular-nums">{loading && s !== "all" && s !== "vip" ? "…" : fmt.integer(counts[s])}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </PageHeader>
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-[26rem] w-full" />
          <p className="text-xs text-muted-foreground">{tg("loading")}</p>
        </div>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(r) => r.c.id}
          onRowClick={(r) => router.push(`/customers/${r.c.id}`)}
          selectable={can("customers", "edit")}
          storageKey="customers"
          initialSorting={[{ id: "spent", desc: true }]}
          empty={<NoResults onClear={() => void set({ q: "", tier: [], tag: [], allergy: false, seg: "all" })} />}
          bulkActions={(sel, clear) => (
            <>
              <TagButton
                onTag={async (tag) => {
                  await api.customers.tag(
                    sel.map((r) => r.c.id),
                    tag,
                  );
                  toast.success(t("bulk.tagged", { count: sel.length }));
                  clear();
                }}
              />
              <Button size="sm" variant="ghost" onClick={() => setCampaign(sel.map((r) => r.c))}>
                <Megaphone />
                {t("bulk.campaign")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  const lines = ["name,phone,email,tier,points,visits,spent", ...sel.map((r) => [r.c.name, r.c.phone, r.c.email ?? "", r.c.tier, r.c.points, r.s?.visits ?? 0, fmt.moneyNumber(r.s?.spent ?? 0)].join(","))];
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\n")], { type: "text/csv" }));
                  a.download = "customers-selection.csv";
                  a.click();
                  clear();
                }}
              >
                <Download />
                {t("bulk.export")}
              </Button>
            </>
          )}
          toolbar={(table) => (
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <SearchInput value={q.q} onChange={(v) => void set({ q: v })} placeholder={t("search")} className="w-full sm:w-64" />
                <FilterPopover label={t("filters.tier")} value={q.tier} onChange={(v) => void set({ tier: v as Tier[] })} options={TIERS.map((x) => ({ value: x, label: <TierBadge tier={x} />, count: all.filter((r) => r.c.tier === x).length }))} />
                <FilterPopover label={t("filters.tag")} icon={<Tag className="size-3.5" />} value={q.tag} onChange={(v) => void set({ tag: v })} options={tags.map((x) => ({ value: x, label: tagLabel(x), count: all.filter((r) => r.c.tags.includes(x)).length }))} />
                <Button size="sm" variant={q.allergy ? "default" : "outline"} className="h-8 rounded-full" aria-pressed={q.allergy} onClick={() => void set({ allergy: !q.allergy })}>
                  <AlertTriangle />
                  {t("filters.allergy")}
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <ColumnsMenu table={table} />
                <ExportButton table={table} name="customers" />
              </div>
            </div>
          )}
        />
      )}
      <CampaignDialog list={campaign} onClose={() => setCampaign(null)} />
      <Sheet open={!!q.new} onOpenChange={(o) => !o && void set({ new: null })}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">
          {q.new ? (
            <CustomerForm
              onDone={(id) => {
                void set({ new: null });
                if (id) router.push(`/customers/${id}`);
              }}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function TagButton({ onTag }: { onTag: (tag: string) => void }) {
  const t = useTranslations("guests.customers");
  const [open, setOpen] = useState(false);
  const [tag, setTag] = useState("");
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="sm" variant="ghost">
          <Tag />
          {t("bulk.tag")}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-60 space-y-2">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!tag.trim()) return;
            onTag(tag.trim());
            setTag("");
            setOpen(false);
          }}
        >
          <Input value={tag} onChange={(e) => setTag(e.target.value)} placeholder={t("tagPrompt")} autoFocus className="h-8" />
          <Button type="submit" size="sm">
            <Plus />
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function CampaignDialog({ list, onClose }: { list: Customer[] | null; onClose: () => void }) {
  const t = useTranslations("guests.customers.campaign");
  const tg = useTranslations("guests");
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<"sms" | "email">("sms");
  const [message, setMessage] = useState("");
  const opted = (list ?? []).filter((c) => c.marketingOptIn && (channel === "sms" || c.email));
  return (
    <Dialog open={!!list} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description", { count: list?.length ?? 0 })}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="cp-name">{t("name")}</Label>
            <Input id="cp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("namePlaceholder")} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("channel")}</Label>
            <Segmented
              label={t("channel")}
              size="sm"
              value={channel}
              onChange={setChannel}
              options={[
                { value: "sms", label: "SMS" },
                { value: "email", label: "Email" },
              ]}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cp-msg">{t("message")}</Label>
            <Textarea id="cp-msg" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t("messagePlaceholder")} />
          </div>
          <p className="text-xs text-muted-foreground">{t("optedIn", { count: opted.length })}</p>
        </div>
        <DialogFooter>
          <Button
            disabled={!name.trim() || !opted.length}
            onClick={async () => {
              try {
                await api.customers.campaign(
                  opted.map((c) => c.id),
                  channel,
                  name.trim(),
                );
                toast.success(t("sent", { name: name.trim(), count: opted.length }));
                setName("");
                setMessage("");
                onClose();
              } catch {
                toast.error(tg("failed"));
              }
            }}
          >
            <Megaphone />
            {t("send")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
