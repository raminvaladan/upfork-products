"use client";

import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { GirihPattern } from "@/components/brand/logo";
import { Illustration, type IllustrationName } from "@/components/media/illustration";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Empty, filtered-empty and success states: an illustration, a sentence, one clear action. */
export function EmptyState({
  illustration = "magnifier",
  title,
  description,
  action,
  className,
  size = "md",
  pattern,
}: {
  illustration?: IllustrationName;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg";
  pattern?: boolean;
}) {
  return (
    <div className={cn("relative isolate grid place-items-center overflow-hidden px-6 text-center", size === "sm" ? "py-8" : size === "lg" ? "py-20" : "py-14", className)}>
      {pattern ? <GirihPattern className="absolute inset-0 -z-10 text-foreground" opacity={0.05} id="empty-girih" /> : null}
      <Illustration name={illustration} size={size === "sm" ? 96 : size === "lg" ? 180 : 140} />
      <h3 className={cn("mt-3 font-semibold", size === "lg" ? "font-display text-2xl" : "text-base")}>{title}</h3>
      {description ? <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ onRetry, className }: { onRetry?: () => void; className?: string }) {
  const t = useTranslations("common");
  return (
    <EmptyState
      className={className}
      illustration="stove"
      title={t("states.error")}
      description={t("states.errorHint")}
      action={
        onRetry ? (
          <Button variant="outline" onClick={onRetry}>
            <RotateCcw />
            {t("actions.retry")}
          </Button>
        ) : undefined
      }
    />
  );
}

export function NoResults({ onClear, className }: { onClear?: () => void; className?: string }) {
  const t = useTranslations("common");
  return (
    <EmptyState
      className={className}
      size="sm"
      illustration="magnifier"
      title={t("states.noResults")}
      description={t("states.noResultsHint")}
      action={
        onClear ? (
          <Button variant="outline" size="sm" onClick={onClear}>
            {t("actions.clearFilters")}
          </Button>
        ) : undefined
      }
    />
  );
}
