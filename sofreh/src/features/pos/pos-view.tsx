"use client";

import { useTranslations } from "next-intl";
import { FlyLayer } from "./fly-layer";
import { CategoryRail, CategoryStrip } from "./menu/category-rail";
import { ProductArea } from "./menu/product-area";
import { ProductToolbar } from "./menu/product-toolbar";
import { OfflineBanner } from "./offline-banner";
import { HeldOrders } from "./panels/held-orders";
import { QrInbox } from "./panels/qr-inbox";
import { RecentOrders } from "./panels/recent-orders";
import { StaffSwitch } from "./panels/staff-switch";
import { TablePicker } from "./panels/table-picker";
import { PaymentOverlay } from "./payment/payment-overlay";
import { PrintHost } from "./print-host";
import { ComboBuilder } from "./sheet/combo-builder";
import { ModifierSheet } from "./sheet/modifier-sheet";
import { QuickLook } from "./sheet/quick-look";
import { MobileTicket } from "./ticket/mobile-ticket";
import { TicketPanel } from "./ticket/ticket-panel";
import { VoidDialog } from "./ticket/void-dialog";
import { PosTopBar } from "./top-bar/top-bar";
import { usePosIntents, usePosShortcuts } from "./use-pos-intents";

/**
 * The register. ≥ 1280 px: category rail · dishes · ticket (420 px). 1024–1279: categories scroll above the
 * dishes, ticket 360 px. < 1024: dishes full width, the ticket is a bottom sheet behind a summary bar.
 */
export function PosView() {
  const t = useTranslations("pos.rail");
  usePosIntents();
  usePosShortcuts();
  return (
    <>
      <OfflineBanner />
      <PosTopBar />
      <div className="flex min-h-0 flex-1">
        <CategoryRail className="hidden xl:flex" />
        <main className="flex min-w-0 flex-1 flex-col" aria-label={t("label")}>
          <CategoryStrip className="xl:hidden" />
          <ProductToolbar />
          <ProductArea />
        </main>
        <aside className="hidden w-[360px] shrink-0 border-s lg:flex xl:w-[420px]">
          <TicketPanel />
        </aside>
      </div>
      <MobileTicket />
      <ModifierSheet />
      <ComboBuilder />
      <QuickLook />
      <VoidDialog />
      <TablePicker />
      <StaffSwitch />
      <HeldOrders />
      <QrInbox />
      <RecentOrders />
      <PaymentOverlay />
      <PrintHost />
      <FlyLayer />
    </>
  );
}
