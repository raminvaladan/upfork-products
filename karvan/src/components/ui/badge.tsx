import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2 [&>svg]:pointer-events-none [&>svg]:size-3.5!",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground [a]:hover:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_14%)]",
        soft: "bg-primary-soft text-primary-soft-foreground [a]:hover:bg-[color-mix(in_oklab,var(--primary-soft),var(--primary)_14%)]",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_6%)]",
        outline: "border-input-strong/50 text-foreground [a]:hover:bg-muted",
        accent: "bg-accent text-accent-foreground",
        "accent-soft": "bg-accent-soft text-accent-text",
        highlight: "bg-highlight text-highlight-foreground",
        "highlight-soft": "bg-highlight-soft text-highlight-text",
        lapis: "bg-lapis-soft text-lapis-text",
        success: "bg-success-soft text-success-text",
        warning: "bg-warning-soft text-warning-text",
        destructive: "bg-destructive-soft text-destructive-text",
        info: "bg-info-soft text-info-text",
        ghost: "hover:bg-muted",
        glass: "glass text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">({ className: cn(badgeVariants({ variant }), className) }, props),
    render,
    state: { slot: "badge", variant },
  })
}

export { Badge, badgeVariants }
