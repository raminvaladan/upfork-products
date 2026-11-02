import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

import { Spinner } from "@/components/ui/spinner"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center rounded-control border border-transparent bg-clip-padding font-medium whitespace-nowrap transition-[background-color,border-color,color,box-shadow,scale] duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:not-aria-[haspopup]:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 motion-reduce:active:not-aria-[haspopup]:scale-100 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.125em] pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:top-1/2 pointer-coarse:after:h-11 pointer-coarse:after:-translate-y-1/2",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_14%)] active:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_22%)] aria-pressed:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_22%)]",
        accent:
          "bg-accent text-accent-foreground shadow-xs hover:bg-[color-mix(in_oklab,var(--accent),var(--foreground)_10%)] active:bg-[color-mix(in_oklab,var(--accent),var(--foreground)_18%)] aria-pressed:bg-[color-mix(in_oklab,var(--accent),var(--foreground)_18%)]",
        outline:
          "border-input-strong/60 bg-transparent text-foreground hover:border-input-strong hover:bg-muted active:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)] aria-expanded:bg-muted aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary-soft-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_6%)] active:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_11%)] aria-expanded:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_6%)] aria-pressed:bg-primary-soft aria-pressed:text-primary-soft-foreground",
        ghost:
          "text-foreground hover:bg-muted active:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)] aria-expanded:bg-muted aria-pressed:bg-primary-soft aria-pressed:text-primary-soft-foreground",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-[color-mix(in_oklab,var(--destructive),var(--foreground)_14%)] active:bg-[color-mix(in_oklab,var(--destructive),var(--foreground)_22%)]",
        "destructive-soft":
          "bg-destructive-soft text-destructive-text hover:bg-[color-mix(in_oklab,var(--destructive-soft),var(--destructive)_16%)] active:bg-[color-mix(in_oklab,var(--destructive-soft),var(--destructive)_24%)]",
        success: "bg-success text-success-foreground shadow-xs",
        glass: "glass text-foreground hover:bg-[color-mix(in_oklab,var(--glass-solid)_86%,transparent)]",
        link: "h-auto! p-0! text-primary-text underline-offset-4 hover:underline active:opacity-80",
      },
      size: {
        default: "h-(--control-h) gap-2 px-4 text-sm has-data-[icon=inline-end]:pe-3 has-data-[icon=inline-start]:ps-3",
        xs: "h-7 gap-1 rounded-md px-2 text-xs has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5",
        sm: "h-(--control-h-sm) gap-1.5 rounded-md px-3 text-[0.8125rem] has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2",
        lg: "h-13 gap-2.5 px-6 text-base has-data-[icon=inline-end]:pe-5 has-data-[icon=inline-start]:ps-5",
        icon: "size-(--control-h)",
        "icon-xs": "size-7 rounded-md",
        "icon-sm": "size-(--control-h-sm) rounded-md",
        "icon-lg": "size-13",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Shows a spinner, keeps the width, and blocks the click while staying focusable (aria-busy tells assistive tech). */
    loading?: boolean
  }

function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  children,
  ...props
}: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }), loading && "cursor-progress")}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <span className="inline-flex items-center gap-[inherit] opacity-0">{children}</span>
          <span className="absolute inset-0 grid place-items-center">
            <Spinner />
          </span>
        </>
      ) : (
        children
      )}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
