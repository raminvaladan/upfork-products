"use client";

import { ArrowLeft, FileCheck2, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Guard } from "@/components/domain/can";
import { MoneyInput } from "@/components/domain/money-input";
import { Ready } from "@/components/domain/ready";
import { DishImage } from "@/components/media/dish-image";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useFormat, useL } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import { invoiceTotals } from "@/lib/invoice";
import { DAY, iso } from "@/lib/time";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Invoice, InvoiceLine } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb, useNow } from "@/store/hooks";
import { InvoiceDocument } from "./invoice-document";
import { Paper } from "./paper";

export function InvoiceEditor() {
  return (
    <Ready fallback={<Skeleton className="h-[40rem] w-full" />}>
      <Guard resource="invoices" action="create">
        <Body />
      </Guard>
    </Ready>
  );
}

let seq = 0;
const lineId = () => `draft-${++seq}`;

function Body() {
  const t = useTranslations("finance.editor");
  const tf = useTranslations("finance");
  const fmt = useFormat();
  const l = useL();
  const router = useRouter();
  const now = useNow(60_000);
  const settings = useDb((d) => d.settings);
  const items = useDb((d) => d.items);
  const customers = useDb((d) => d.customers);
  const [customerId, setCustomerId] = useState("");
  const [bill, setBill] = useState({ name: "", email: "", taxId: "", address: "", phone: "" });
  const [lines, setLines] = useState<InvoiceLine[]>([]);
  const [dueDays, setDueDays] = useState(14);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const companies = useMemo(() => Object.values(customers).sort((a, b) => Number(!!b.company) - Number(!!a.company) || a.name.localeCompare(b.name)), [customers]);

  const pickCustomer = (id: string) => {
    setCustomerId(id);
    const c = customers[id];
    if (c) setBill({ name: c.company ?? l.name(c), email: c.email ?? "", taxId: c.taxId ?? "", address: "", phone: c.phone });
  };
  const addItem = (itemId: string) => {
    const it = items[itemId];
    if (!it) return;
    setLines((ls) => [...ls, { id: lineId(), itemId, description: it.name, qty: 1, unitPrice: it.price.amount, taxClassId: it.taxClassId }]);
  };
  const update = (i: number, patch: Partial<InvoiceLine>) => setLines((ls) => ls.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  const draft: Invoice = useMemo(
    () => ({
      id: "draft",
      code: `${settings.invoicePrefix}-${new Date(now).getFullYear()}-${String(getDb().demo.counters.invoice).padStart(4, "0")}`,
      currency: settings.currency,
      customer: { name: bill.name, email: bill.email || undefined, taxId: bill.taxId || undefined, address: bill.address || undefined, phone: bill.phone || undefined, customerId: customerId || undefined },
      lines,
      totals: invoiceTotals(lines, settings),
      status: "unpaid",
      issuedAt: iso(now),
      dueAt: iso(now + dueDays * DAY),
      notes: notes || undefined,
      paymentIds: [],
    }),
    [settings, now, bill, customerId, lines, dueDays, notes],
  );
  const valid = bill.name.trim().length > 0 && lines.some((x) => x.qty > 0);

  const issue = async () => {
    if (!valid) return toast.error(t("required"));
    setBusy(true);
    try {
      const id = await api.invoices.create({ customer: draft.customer, lines: lines.filter((x) => x.qty > 0), dueAt: draft.dueAt, notes: draft.notes });
      toast.success(t("issued", { code: getDb().invoices[id]?.code ?? "" }));
      router.push(`/finance/invoices/${id}`);
    } catch {
      toast.error(tf("failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ms-2 mb-2 text-muted-foreground">
        <Link href="/finance/invoices">
          <ArrowLeft className="rtl:-scale-x-100" />
          {t("back")}
        </Link>
      </Button>
      <PageHeader
        title={t("title")}
        actions={
          <Button onClick={() => void issue()} disabled={busy || !valid}>
            <FileCheck2 />
            {t("issue")}
          </Button>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
        <div className="space-y-5">
          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">{t("customer")}</h2>
            <Select value={customerId} onValueChange={pickCustomer}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("pickCustomer")} />
              </SelectTrigger>
              <SelectContent>
                {companies.slice(0, 60).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <span className="font-medium">{c.company ?? l.name(c)}</span>
                    {c.company ? <span className="text-xs text-muted-foreground">· {l.name(c)}</span> : null}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{t("orType")}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="bill-name">{t("name")}</Label>
                <Input id="bill-name" value={bill.name} onChange={(e) => setBill((b) => ({ ...b, name: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bill-email">{t("email")}</Label>
                <Input id="bill-email" dir="ltr" value={bill.email} onChange={(e) => setBill((b) => ({ ...b, email: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bill-tax">{t("taxId")}</Label>
                <Input id="bill-tax" dir="ltr" value={bill.taxId} onChange={(e) => setBill((b) => ({ ...b, taxId: e.target.value }))} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="bill-addr">{t("address")}</Label>
                <Input id="bill-addr" value={bill.address} onChange={(e) => setBill((b) => ({ ...b, address: e.target.value }))} />
              </div>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">{t("lines")}</h2>
            {lines.length ? (
              <ul className="space-y-2">
                {lines.map((x, i) => (
                  <li key={x.id} className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-start gap-2 rounded-lg border p-2">
                    <span className="grid size-9 place-items-center rounded-md bg-muted">{x.itemId ? <DishImage itemId={x.itemId} size={32} /> : <Plus className="size-4 text-muted-foreground" />}</span>
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_4.5rem_7.5rem]">
                      <Input value={l.t(x.description)} onChange={(e) => update(i, { description: { en: l.fa ? x.description.en : e.target.value, fa: l.fa ? e.target.value : x.description.fa || e.target.value } })} placeholder={t("description")} aria-label={t("description")} className="h-8" />
                      <Input type="number" min={0} step="any" dir="ltr" value={x.qty} onChange={(e) => update(i, { qty: Math.max(0, Number(e.target.value) || 0) })} aria-label={t("qty")} className="h-8" />
                      <MoneyInput size="sm" value={x.unitPrice} onChange={(v) => update(i, { unitPrice: v ?? 0 })} aria-label={t("price")} />
                      <Select value={x.taxClassId} onValueChange={(v) => update(i, { taxClassId: v })}>
                        <SelectTrigger className="h-8 w-full" aria-label={t("taxClass")}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {settings.taxClasses.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {l.t(c.name)} · {fmt.percent(c.rate / 100)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="sm:col-span-2">
                        <MoneyInput size="sm" value={x.discount} onChange={(v) => update(i, { discount: v || undefined })} placeholder={t("discount")} aria-label={t("discount")} />
                      </div>
                    </div>
                    <Button size="icon-sm" variant="ghost" aria-label={t("remove")} onClick={() => setLines((ls) => ls.filter((_, k) => k !== i))}>
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Select value="" onValueChange={addItem}>
                <SelectTrigger className="w-full sm:w-64">
                  <Plus className="size-4" />
                  <SelectValue placeholder={t("addItem")} />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(items).map((it) => (
                    <SelectItem key={it.id} value={it.id}>
                      <DishImage itemId={it.id} size={20} />
                      {l.t(it.name)}
                      <span className="ms-auto text-xs text-muted-foreground">{fmt.money(it.price.amount)}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" className="h-9" onClick={() => setLines((ls) => [...ls, { id: lineId(), description: { en: "", fa: "" }, qty: 1, unitPrice: 0, taxClassId: "standard" }])}>
                <Plus />
                {t("addFree")}
              </Button>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border bg-card p-4">
            <Label>{t("due")}</Label>
            <div className="flex flex-wrap gap-1.5">
              {[0, 7, 14, 30, 45].map((d) => (
                <button key={d} type="button" onClick={() => setDueDays(d)} aria-pressed={dueDays === d} className={cn("h-8 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors", dueDays === d ? "border-primary-edge bg-accent text-accent-foreground" : "hover:bg-muted")}>
                  {d === 0 ? fmt.date(now, "monthDay") : t("dueIn", { days: fmt.integer(d) })}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-notes">{t("notes")}</Label>
              <Textarea id="inv-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </section>
        </div>
        <section className="space-y-2 xl:sticky xl:top-20">
          <h2 className="text-sm font-semibold text-muted-foreground">{t("preview")}</h2>
          <Paper>
            <InvoiceDocument inv={draft} />
          </Paper>
        </section>
      </div>
    </>
  );
}
