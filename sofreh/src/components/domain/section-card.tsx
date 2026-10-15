"use client";

import { ArrowRight, MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type CardMenuItem = { label: string; onSelect: () => void; icon?: ReactNode; destructive?: boolean };

/** The standard card: title, description, actions, a ⋯ menu and an optional footer link. */
export function SectionCard({
  title,
  description,
  actions,
  menu,
  footer,
  footerHref,
  children,
  className,
  bodyClassName,
  id,
  flush,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  menu?: CardMenuItem[];
  footer?: ReactNode;
  footerHref?: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
  /** No body padding (tables, maps). */
  flush?: boolean;
}) {
  return (
    <section id={id} className={cn("flex min-w-0 flex-col rounded-lg border bg-card shadow-xs", className)}>
      {title || actions || menu ? (
        <header className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
          <div className="min-w-0">
            {title ? <h2 className="truncate text-[0.9375rem] leading-tight font-semibold">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{description}</p> : null}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {actions}
            {menu?.length ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon-sm" variant="ghost" aria-label="More">
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {menu.map((m) => (
                    <DropdownMenuItem key={m.label} onSelect={m.onSelect} variant={m.destructive ? "destructive" : "default"}>
                      {m.icon}
                      {m.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </header>
      ) : null}
      <div className={cn("min-h-0 flex-1", !flush && "px-5 pb-5", !title && !actions && !menu && !flush && "pt-5", bodyClassName)}>{children}</div>
      {footer || footerHref ? (
        <footer className="border-t px-5 py-3">
          {footerHref ? (
            <Link href={footerHref} className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-primary-ink hover:underline">
              {footer}
              <ArrowRight className="size-3.5 rtl:-scale-x-100" />
            </Link>
          ) : (
            footer
          )}
        </footer>
      ) : null}
    </section>
  );
}
