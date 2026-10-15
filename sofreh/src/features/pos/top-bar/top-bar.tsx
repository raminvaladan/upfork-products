"use client";

import { useTranslations } from "next-intl";
import { LogoMark } from "@/components/brand/logo";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Link } from "@/i18n/navigation";
import { TableChip } from "./chips";
import { CustomerChip } from "./customer-chip";
import { MoreMenu } from "./more-menu";
import { OrderTypeControl } from "./order-type";
import { Clock, HeldButton, NetworkDot, SearchButton, StaffButton } from "./status";

/** The register's 64 px bar: brand, order type, table, guest, held, search, clock, network, staff, more. */
export function PosTopBar() {
  const t = useTranslations("pos.topbar");
  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b bg-background/90 px-2 backdrop-blur-xl md:gap-2.5 md:px-3" data-print-hide>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link href="/dashboard" className="grid size-12 shrink-0 place-items-center rounded-xl transition-transform hover:scale-[1.03] active:scale-95" aria-label={t("backOffice")}>
            <LogoMark size={40} />
          </Link>
        </TooltipTrigger>
        <TooltipContent>{t("backOffice")}</TooltipContent>
      </Tooltip>
      <div className="xl:hidden">
        <OrderTypeControl compact />
      </div>
      <div className="hidden xl:block">
        <OrderTypeControl />
      </div>
      <TableChip className="hidden md:inline-flex" />
      <CustomerChip className="hidden md:inline-flex" />
      <div className="ms-auto flex items-center gap-1 md:gap-1.5">
        <HeldButton compact />
        <div className="hidden md:block">
          <SearchButton />
        </div>
        <Clock className="hidden px-1 lg:block" />
        <NetworkDot />
        <StaffButton showName />
        <MoreMenu />
      </div>
    </header>
  );
}
