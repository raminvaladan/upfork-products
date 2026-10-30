import { ArrowRight } from "lucide-react"
import Link from "@/components/kit/intent-link"
import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * The card every widget sits in (§7.5, §11.7): 20px padding (16px compact), a header row — title and optional
 * description left, actions right — 16px to the body, and an optional footer under a border holding a ghost link.
 */
export function SectionCard({
  title,
  description,
  actions,
  footer,
  children,
  className,
  bodyClassName,
  as: Tag = "section",
  ...props
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  footer?: React.ReactNode
  children?: React.ReactNode
  className?: string
  bodyClassName?: string
  as?: "section" | "div" | "article"
} & Omit<React.HTMLAttributes<HTMLElement>, "title">) {
  const headingId = React.useId()
  return (
    <Tag
      aria-labelledby={title ? headingId : undefined}
      className={cn("flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-card shadow-xs inset-shadow-highlight", className)}
      {...props}
    >
      {(title || actions) && (
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            {title && (
              <h2 id={headingId} className="text-card-title text-foreground">
                {title}
              </h2>
            )}
            {description && <p className="text-small text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="-mt-0.5 flex shrink-0 items-center gap-1.5">{actions}</div>}
        </div>
      )}
      <div className={cn("flex min-w-0 flex-1 flex-col", bodyClassName)}>{children}</div>
      {footer && <div className="-mb-1 flex items-center justify-between gap-3 border-t pt-3">{footer}</div>}
    </Tag>
  )
}

/** The footer's ghost "View all →" link (replaces full-width solid buttons inside cards, §7.3). */
export function CardFooterLink({ href, children, onClick }: { href?: string; children: React.ReactNode; onClick?: () => void }) {
  const classes =
    "group -mx-2 inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-body-strong text-primary transition-colors duration-(--dur-fast) hover:bg-accent dark:text-primary-soft-foreground"
  const content = (
    <>
      {children}
      <ArrowRight aria-hidden strokeWidth={1.75} className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-0.5" />
    </>
  )
  if (href) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    )
  }
  return (
    <button type="button" onClick={onClick} className={classes}>
      {content}
    </button>
  )
}
