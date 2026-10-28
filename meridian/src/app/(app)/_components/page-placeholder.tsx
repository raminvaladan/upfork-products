import { itemByHref, pageTitleOf } from "@/lib/navigation"

/**
 * A route's stand-in until its phase builds it (§15: phases 4–7): the page's h1 and its one-line description, so every
 * route can be navigated inside the shell.
 */
export function PagePlaceholder({ href, title, description }: { href?: string; title?: string; description?: string }) {
  const item = href ? itemByHref(href) : undefined
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-h1 text-foreground">{title ?? (item && pageTitleOf(item))}</h1>
      <p className="text-small text-muted-foreground">{description ?? item?.description}</p>
    </div>
  )
}
