"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "cn"

function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent transition-colors after:absolute after:-inset-x-2 after:-inset-y-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.96] aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=default]:h-6.5 data-[size=default]:w-11 data-[size=sm]:h-5 data-[size=sm]:w-8 data-checked:bg-primary hover:data-checked:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_14%)] data-unchecked:bg-input-strong hover:data-unchecked:bg-[color-mix(in_oklab,var(--input-strong),var(--foreground)_18%)] data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {/* The travel reads the direction variable, so an LTR island inside a Persian page still slides the right way. */}
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none ms-0.5 block rounded-full bg-card shadow-xs transition-[translate] duration-250 ease-karvan group-data-[size=default]/switch:size-5.5 group-data-[size=sm]/switch:size-4 group-data-[size=default]/switch:data-checked:translate-x-[calc(var(--dir)*1rem)] group-data-[size=sm]/switch:data-checked:translate-x-[calc(var(--dir)*0.625rem)]"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
