import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Every back-office page starts with this: a display title, one line of description, actions at the end
 * and optional tabs or filters below.
 */
export function PageHeader({
  title,
  description,
  actions,
  children,
  eyebrow,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  eyebrow?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-6 space-y-4", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 space-y-1">
          {eyebrow ? <div className="text-xs font-medium text-muted-foreground">{eyebrow}</div> : null}
          <h1 className="font-display text-[1.75rem] leading-tight font-semibold tracking-tight text-balance sm:text-[2rem] rtl:font-bold">{title}</h1>
          {description ? <p className="max-w-2xl text-[0.9375rem] text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </header>
  );
}
