"use client";

import {
  Bell,
  Building2,
  CalendarDays,
  Clock,
  CreditCard,
  Languages,
  Palette,
  Percent,
  Plug,
  Printer,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Store,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Guard } from "@/components/domain/can";
import { Ready } from "@/components/domain/ready";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePageCrumb } from "@/components/shell/breadcrumbs";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { SectionProvider, useReadOnly } from "./kit";
import { AppearanceSection } from "./sections/appearance";
import { BranchesSection } from "./sections/branches";
import { DevicesSection } from "./sections/devices";
import { HoursSection } from "./sections/hours";
import { IntegrationsSection } from "./sections/integrations";
import { LocalizationSection } from "./sections/localization";
import { NotificationsSection } from "./sections/notifications";
import { OrderingSection } from "./sections/ordering";
import { PaymentsSection } from "./sections/payments";
import { ReceiptsSection } from "./sections/receipts";
import { ReservationsSection } from "./sections/reservations";
import { SecuritySection } from "./sections/security";
import { StoreSection } from "./sections/store";
import { TaxesSection } from "./sections/taxes";

export const SECTIONS = [
  { key: "store", icon: Store, group: "business", view: StoreSection },
  { key: "branches", icon: Building2, group: "business", view: BranchesSection },
  { key: "localization", icon: Languages, group: "business", view: LocalizationSection },
  { key: "taxes", icon: Percent, group: "business", view: TaxesSection },
  { key: "ordering", icon: ShoppingBag, group: "service", view: OrderingSection },
  { key: "payments", icon: CreditCard, group: "service", view: PaymentsSection },
  { key: "hours", icon: Clock, group: "service", view: HoursSection },
  { key: "reservations", icon: CalendarDays, group: "service", view: ReservationsSection },
  { key: "receipts", icon: ReceiptText, group: "hardware", view: ReceiptsSection },
  { key: "devices", icon: Printer, group: "hardware", view: DevicesSection },
  { key: "notifications", icon: Bell, group: "system", view: NotificationsSection },
  { key: "integrations", icon: Plug, group: "system", view: IntegrationsSection },
  { key: "appearance", icon: Palette, group: "system", view: AppearanceSection },
  { key: "security", icon: ShieldCheck, group: "system", view: SecuritySection },
] as const satisfies readonly { key: string; icon: LucideIcon; group: string; view: () => ReactNode }[];

export type SectionKey = (typeof SECTIONS)[number]["key"];
const GROUPS = ["business", "service", "hardware", "system"] as const;

export function SettingsView({ section }: { section: SectionKey }) {
  return (
    <Ready fallback={<Skeleton className="h-[36rem] w-full" />}>
      <Guard resource="settings">
        <Body section={section} />
      </Guard>
    </Ready>
  );
}

function Body({ section }: { section: SectionKey }) {
  const t = useTranslations("settings");
  const router = useRouter();
  const readOnly = useReadOnly();
  const current = SECTIONS.find((s) => s.key === section) ?? SECTIONS[0];
  const View = current.view;
  usePageCrumb(t(`sections.${current.key}.title`));
  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <h1 className="mb-4 hidden font-display text-3xl font-semibold lg:block rtl:font-bold">{t("title")}</h1>
        <div className="lg:hidden">
          <Select value={current.key} onValueChange={(v) => router.push(`/settings/${v}`)}>
            <SelectTrigger className="w-full" aria-label={t("title")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SECTIONS.map((s) => (
                <SelectItem key={s.key} value={s.key}>
                  <s.icon />
                  {t(`sections.${s.key}.title`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <nav aria-label={t("title")} className="hidden space-y-5 lg:block">
          {GROUPS.map((g) => (
            <div key={g}>
              <p className="mb-1 px-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{t(`groups.${g}`)}</p>
              <ul className="space-y-0.5">
                {SECTIONS.filter((s) => s.group === g).map((s) => {
                  const on = s.key === current.key;
                  return (
                    <li key={s.key}>
                      <Link
                        href={`/settings/${s.key}`}
                        aria-current={on ? "page" : undefined}
                        className={cn("flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors", on ? "bg-card font-semibold shadow-xs ring-1 ring-border" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
                      >
                        <s.icon className={cn("size-4 shrink-0", on && "text-primary-ink")} />
                        {t(`sections.${s.key}.title`)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
      <main className="min-w-0">
        <header className="mb-2">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase lg:hidden">{t("title")}</p>
          <h2 className="font-display text-2xl font-semibold rtl:font-bold">{t(`sections.${current.key}.title`)}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t(`sections.${current.key}.description`)}</p>
          {readOnly ? <p className="mt-3 rounded-lg bg-chip-warning px-3 py-2 text-sm text-chip-warning-foreground">{t("readOnly")}</p> : null}
        </header>
        <SectionProvider value={{ name: NAMES[current.key], readOnly }}>
          <View />
        </SectionProvider>
      </main>
    </div>
  );
}

/** The section's name for the audit log, in both languages. */
const NAMES: Record<SectionKey, { en: string; fa: string }> = {
  store: { en: "store profile", fa: "مشخصات رستوران" },
  branches: { en: "branch", fa: "شعب" },
  localization: { en: "language & region", fa: "زبان و منطقه" },
  taxes: { en: "taxes & billing", fa: "مالیات و صورت‌حساب" },
  ordering: { en: "ordering", fa: "سفارش‌گیری" },
  payments: { en: "payments", fa: "پرداخت‌ها" },
  hours: { en: "opening hours", fa: "ساعات کاری" },
  reservations: { en: "reservations", fa: "رزرو" },
  receipts: { en: "receipt", fa: "رسید" },
  devices: { en: "devices", fa: "دستگاه‌ها" },
  notifications: { en: "notification", fa: "اعلان‌ها" },
  integrations: { en: "integrations", fa: "یکپارچه‌سازی‌ها" },
  appearance: { en: "appearance", fa: "ظاهر" },
  security: { en: "security", fa: "امنیت" },
};
