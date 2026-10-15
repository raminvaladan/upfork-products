/**
 * Catering and company invoices: a separate series (INV-2026-C001…) issued on account, so the demo has invoices in
 * every state — paid, part-paid by deposit, unpaid, overdue and one voided duplicate. Paid by bank transfer.
 */
import { invoiceTotals } from "@/lib/invoice";
import { atMinutes, iso } from "@/lib/time";
import type { Customer, Invoice, InvoiceLine, MenuItem, Payment, Settings } from "@/mock/types";

type Plan = { client: { name: string; phone?: string; email?: string; taxId?: string; address?: string; company?: string }; customerCompany?: string; issued: number; due: number; lines: [string, number][]; service?: number; discount?: number; status: "paid" | "partial" | "unpaid" | "overdue" | "void"; paidShare?: number; note?: string; voidReason?: string };

const PLANS: Plan[] = [
  { client: { name: "Pars Wedding Planners", email: "accounts@parswedding.example", phone: "+98 21 8812 4410", taxId: "41120-778", address: "12 Gandhi St, Tehran" }, issued: -62, due: -32, lines: [["mixed-grill-platter", 12], ["saffron-joojeh", 24], ["shirazi-salad", 20], ["faloodeh-shirazi", 40], ["mint-doogh", 40]], service: 45000, status: "paid", note: "Wedding reception, 80 guests — garden hall" },
  { client: { name: "Atlas Logistics" }, customerCompany: "Atlas Logistics", issued: -51, due: -21, lines: [["teriyaki-chicken-bowl", 8], ["quinoa-power-bowl", 4], ["fresh-lemonade", 12]], status: "void", voidReason: "Duplicate of the team-lunch invoice" },
  { client: { name: "Northwind Studio" }, customerCompany: "Northwind Studio", issued: -41, due: -11, lines: [["double-smash-burger", 10], ["truffle-fries", 10], ["iced-latte", 10]], status: "overdue", note: "Studio launch lunch, delivered" },
  { client: { name: "Atlas Logistics" }, customerCompany: "Atlas Logistics", issued: -20, due: 10, lines: [["koobideh", 8], ["saffron-joojeh", 8], ["shirazi-salad", 8], ["mint-doogh", 16]], service: 12000, status: "partial", paidShare: 0.5, note: "Monthly team lunch — private room" },
  { client: { name: "Behesht School PTA", email: "pta@beheshtschool.example", phone: "+98 21 2240 1188" }, issued: -16, due: -2, lines: [["margherita", 6], ["garden-veggie-pizza", 6], ["cola", 24]], discount: 1500, status: "overdue", note: "Sports day pizza order — 10% charity discount" },
  { client: { name: "Pars Wedding Planners", email: "accounts@parswedding.example", phone: "+98 21 8812 4410", taxId: "41120-778", address: "12 Gandhi St, Tehran" }, issued: -9, due: 5, lines: [["mixed-grill-platter", 8], ["chocolate-lava-cake", 30], ["sparkling-water", 30]], service: 30000, status: "partial", paidShare: 0.3, note: "Engagement dinner — 30% deposit received" },
  { client: { name: "Kooh Mountaineering Club", email: "hello@koohclub.example", phone: "+98 912 330 7781" }, issued: -6, due: 24, lines: [["falafel-bowl", 14], ["greek-salad", 6], ["fresh-lemonade", 20]], status: "unpaid", note: "Packed lunches for the Saturday climb" },
  { client: { name: "Northwind Studio" }, customerCompany: "Northwind Studio", issued: -3, due: 27, lines: [["pesto-gnocchi", 6], ["chicken-alfredo", 6], ["tiramisu", 12]], status: "unpaid", note: "Client workshop catering" },
];

export function buildCateringInvoices(args: { anchor: string; items: Record<string, MenuItem>; customers: Customer[]; settings: Settings }): { invoices: Invoice[]; payments: Payment[] } {
  const { anchor, items, customers, settings } = args;
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  const year = Number(anchor.slice(0, 4));
  PLANS.forEach((p, i) => {
    const company = p.customerCompany ? customers.find((c) => c.company === p.customerCompany) : undefined;
    const id = `inv-cat-${i + 1}`;
    const lines: InvoiceLine[] = p.lines
      .filter(([itemId]) => items[itemId])
      .map(([itemId, qty], k) => ({ id: `${id}-l${k + 1}`, itemId, description: items[itemId].name, qty, unitPrice: items[itemId].price.amount, taxClassId: items[itemId].taxClassId }));
    if (p.service) lines.push({ id: `${id}-svc`, description: { en: "Event service, setup and staff", fa: "خدمات، چیدمان و کادر مراسم" }, qty: 1, unitPrice: p.service, taxClassId: "standard" });
    if (p.discount) lines[0] = { ...lines[0], discount: p.discount };
    const totals = invoiceTotals(lines, settings);
    const issuedAt = iso(atMinutes(anchor, p.issued, 10 * 60 + 15 + i * 7));
    const inv: Invoice = {
      id,
      code: `${settings.invoicePrefix}-${year}-C${String(i + 1).padStart(3, "0")}`,
      currency: settings.currency,
      customer: company ? { name: company.company!, phone: company.phone, email: company.email, taxId: company.taxId, customerId: company.id } : { ...p.client },
      lines,
      totals,
      status: p.status,
      issuedAt,
      dueAt: iso(atMinutes(anchor, p.due, 23 * 60 + 59)),
      notes: p.note,
      paymentIds: [],
      voidReason: p.voidReason,
    };
    const share = p.status === "paid" ? 1 : (p.paidShare ?? 0);
    if (share > 0) {
      const amount = Math.round(totals.total * share);
      const pid = `pay-cat-${i + 1}`;
      payments.push({ id: pid, code: `PAY-C${String(i + 1).padStart(3, "0")}`, invoiceId: id, currency: settings.currency, method: "bank_transfer", amount, tip: 0, status: "completed", at: iso(atMinutes(anchor, p.status === "paid" ? p.due - 3 : p.issued + 1, 11 * 60)), reference: `TRF-${(482100 + i * 137).toString()}`, by: "st-sara", refunds: [] });
      inv.paymentIds = [pid];
      inv.totals = { ...totals, paid: amount, balance: totals.total - amount };
    }
    invoices.push(inv);
  });
  return { invoices, payments };
}
