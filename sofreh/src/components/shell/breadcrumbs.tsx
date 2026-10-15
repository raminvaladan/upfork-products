"use client";

import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { create } from "zustand";
import { navGroups } from "@/config/nav";
import { Link, usePathname } from "@/i18n/navigation";
import { isActivePath } from "./sidebar-nav";

/** Pages deeper than a nav item (an order, a guest…) name their last crumb with usePageCrumb(). */
const useCrumbStore = create<{ label: string | null; path: string | null }>(() => ({ label: null, path: null }));

export function usePageCrumb(label: string | null | undefined) {
  const pathname = usePathname();
  useEffect(() => {
    useCrumbStore.setState({ label: label ?? null, path: pathname });
    return () => useCrumbStore.setState({ label: null, path: null });
  }, [label, pathname]);
}

export function Breadcrumbs() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const crumb = useCrumbStore();
  let group: string | null = null;
  let item: { key: string; href: string } | null = null;
  for (const g of navGroups) {
    const hit = g.items.find((i) => isActivePath(pathname, i));
    if (hit) {
      group = g.key;
      item = hit;
      break;
    }
  }
  const deeper = item && pathname !== item.href.split("?")[0] && crumb.path === pathname && crumb.label;
  const parts: { label: string; href?: string }[] = [];
  if (group) parts.push({ label: t(`groups.${group}`) });
  if (item) parts.push({ label: t(`items.${item.key}`), href: deeper ? item.href : undefined });
  if (deeper) parts.push({ label: crumb.label! });
  if (!parts.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        {parts.map((p, i) => (
          <li key={i} className={i < parts.length - 1 ? "hidden items-center gap-1.5 text-muted-foreground md:flex" : "min-w-0 truncate font-medium"}>
            {p.href ? (
              <Link href={p.href} className="hover:text-foreground">
                {p.label}
              </Link>
            ) : (
              <span className="truncate">{p.label}</span>
            )}
            {i < parts.length - 1 ? <ChevronRight className="size-3.5 opacity-60 rtl:-scale-x-100" aria-hidden /> : null}
          </li>
        ))}
      </ol>
    </nav>
  );
}
