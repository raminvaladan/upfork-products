"use client";

import type { ReactNode } from "react";
import { Guard } from "@/components/domain/can";
import { Ready } from "@/components/domain/ready";
import { Skeleton } from "@/components/ui/skeleton";
import type { Action, Resource } from "@/mock/types";

/**
 * A menu page: the skeleton until the restaurant data is built in this tab, then the permission check,
 * then the view. (The check needs the roles, so it runs after the data is ready — no 403 flash.)
 */
export function MenuPage({ resource, action, skeleton, children }: { resource: Resource; action?: Action; skeleton: ReactNode; children: ReactNode }) {
  return (
    <Ready fallback={skeleton}>
      <Guard resource={resource} action={action}>
        {children}
      </Guard>
    </Ready>
  );
}

/** The header's skeleton: the same height as PageHeader so nothing jumps. */
export function HeaderSkeleton({ actions = 2 }: { actions?: number }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4" aria-hidden>
      <div className="space-y-2.5">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-80 max-w-[70vw]" />
      </div>
      <div className="flex gap-2">
        {Array.from({ length: actions }, (_, i) => (
          <Skeleton key={i} className="h-9 w-28" />
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 8, className = "grid-cols-[repeat(auto-fill,minmax(min(100%,13.5rem),1fr))]", height = "h-56" }: { count?: number; className?: string; height?: string }) {
  return (
    <div className={`grid gap-4 ${className}`} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={`${height} rounded-xl`} />
      ))}
    </div>
  );
}
