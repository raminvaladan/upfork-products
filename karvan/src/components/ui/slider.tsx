import { Slider as SliderPrimitive } from "@base-ui/react/slider"
import { cn } from "cn"

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  thumbForce,
  "aria-label": label,
  thumbLabels,
  ...props
}: SliderPrimitive.Root.Props & {
  /** Shows a thumb state on /design-system: "hover", "focus" or "active". */
  thumbForce?: string
  /** One name per thumb, for a range: Base UI names the thumb's input, not the root. */
  thumbLabels?: string[]
}) {
  const _values = Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : [min, max]

  return (
    <SliderPrimitive.Root
      className={cn("data-horizontal:w-full data-vertical:h-full", className)}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      {...props}
    >
      <SliderPrimitive.Control className="relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col">
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative grow overflow-hidden rounded-full bg-muted select-none data-horizontal:h-1.5 data-horizontal:w-full data-vertical:h-full data-vertical:w-1"
        >
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className="bg-primary select-none data-horizontal:h-full data-vertical:w-full"
          />
        </SliderPrimitive.Track>
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            data-force={thumbForce}
            aria-label={thumbLabels?.[index] ?? label}
            getAriaValueText={(formatted) => formatted}
            key={index}
            className="relative block size-6 shrink-0 rounded-full border-2 border-primary bg-card shadow-sm ring-primary/25 transition-[color,box-shadow] select-none after:absolute after:-inset-2.5 hover:ring-4 active:ring-6 disabled:pointer-events-none disabled:opacity-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring data-[force~=focus]:outline-2 data-[force~=focus]:outline-offset-2 data-[force~=focus]:outline-ring"
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
