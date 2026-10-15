import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap select-none transition-[background-color,color,box-shadow,transform,filter] duration-150 ease-[var(--ease-soft)] outline-none active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:outline aria-invalid:outline-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground edge-primary hover:brightness-[0.96] dark:hover:brightness-[1.06]",
        ink: "bg-foreground text-background shadow-xs hover:bg-foreground/90",
        destructive: "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90",
        outline: "border border-input bg-card text-foreground shadow-xs hover:bg-muted hover:text-foreground dark:bg-card",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/75",
        ghost: "text-foreground hover:bg-muted",
        link: "h-auto px-0 text-primary-ink underline-offset-4 hover:underline active:translate-y-0",
        "soft-success": "bg-chip-success text-chip-success-foreground hover:brightness-[0.97]",
        "soft-warning": "bg-chip-warning text-chip-warning-foreground hover:brightness-[0.97]",
        "soft-danger": "bg-chip-danger text-chip-danger-foreground hover:brightness-[0.97]",
        "soft-info": "bg-chip-info text-chip-info-foreground hover:brightness-[0.97]",
        "soft-plum": "bg-chip-plum text-chip-plum-foreground hover:brightness-[0.97]",
        "soft-neutral": "bg-chip-neutral text-chip-neutral-foreground hover:brightness-[0.97]",
      },
      size: {
        default: "h-9 px-4 has-[>svg]:px-3",
        xs: "h-7 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-8 gap-1.5 rounded-md px-3 text-[0.8125rem] has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-5 has-[>svg]:px-4",
        xl: "h-12 rounded-lg px-6 text-base has-[>svg]:px-5 [&_svg:not([class*='size-'])]:size-5",
        "2xl": "h-14 rounded-xl px-7 text-base font-semibold has-[>svg]:px-6 [&_svg:not([class*='size-'])]:size-5",
        icon: "size-9",
        "icon-xs": "size-7 rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
        "icon-xl": "size-12 rounded-lg [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
