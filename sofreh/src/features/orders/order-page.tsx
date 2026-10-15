"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { Guard } from "@/components/domain/can";
import { EmptyState } from "@/components/domain/empty-state";
import { Ready } from "@/components/domain/ready";
import { usePageCrumb } from "@/components/shell/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { useDb, useHistory } from "@/store/hooks";
import { OrderDetail, OrderHead, OrderPrimaryActions } from "./order-detail";
import { OrderOverlays } from "./order-overlays";

export function OrderPage({ id }: { id: string }) {
  return (
    <Ready fallback={<PageSkeleton />}>
      <Guard resource="orders">
        <Body id={id} />
        <OrderOverlays />
      </Guard>
    </Ready>
  );
}

function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy>
      <Skeleton className="h-5 w-28" />
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Skeleton className="h-[32rem]" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

function Body({ id }: { id: string }) {
  const t = useTranslations("orders.detail");
  const fmt = useFormat();
  const order = useDb((d) => d.orders[id]);
  // Older orders live in the 120-day history; ask for it only when the order isn't in today's data.
  const history = useHistory(!order);
  usePageCrumb(order ? `#${fmt.digits(order.number)}` : null);

  if (!order) {
    if (history !== "ready") return <PageSkeleton />;
    return (
      <EmptyState
        illustration="magnifier"
        title={t("notFound")}
        description={t("notFoundHint")}
        action={
          <Button asChild variant="outline">
            <Link href="/orders">{t("back")}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div className="space-y-5">
      <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
        <Link href="/orders">
          <ArrowLeft className="rtl:-scale-x-100" />
          {t("back")}
        </Link>
      </Button>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <OrderHead order={order} size="lg" />
        <OrderPrimaryActions order={order} />
      </div>
      <OrderDetail order={order} variant="page" />
    </div>
  );
}
