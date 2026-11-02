import { cn } from "@/lib/utils"

type TicketProps = React.ComponentProps<"div"> & {
  /** The torn-off part of the ticket: the code, the QR, the price. */
  stub: React.ReactNode
  /** Where the tear line falls, from the inline start. */
  cut?: string
  /** Height of the stub when the ticket tears across on a narrow screen. */
  stubHeight?: string
  surface?: "card" | "primary" | "night" | "accent"
}

const surfaces = {
  card: "bg-card text-card-foreground",
  primary: "bg-primary text-primary-foreground",
  night: "band-night",
  accent: "bg-accent text-accent-foreground",
} as const

/**
 * Boarding-pass shape (brief §2): notches cut with a CSS mask, a dashed tear line, and the shadow on a wrapper because
 * a mask clips box-shadow. Coupons, e-tickets, vouchers and gift cards all use it. The tear line is measured from the
 * inline start, so the stub moves to the other side in RTL; below 640 px the ticket tears across instead.
 */
function Ticket({
  children,
  stub,
  cut = "68%",
  stubHeight = "7.5rem",
  surface = "card",
  className,
  style,
  ...props
}: TicketProps) {
  return (
    <div className="ticket-shadow">
      <div
        {...props}
        style={{ "--ticket-cut": cut, "--ticket-stub": stubHeight, ...style } as React.CSSProperties}
        className={cn("ticket", surfaces[surface], className)}
      >
        <div className="min-w-0 p-5 sm:p-6">{children}</div>
        <div className="relative min-w-0 p-5 sm:p-6">
          <span
            aria-hidden="true"
            className="absolute inset-x-5 top-0 border-t-2 border-dashed border-current opacity-25 sm:inset-x-auto sm:inset-y-5 sm:start-0 sm:border-s-2 sm:border-t-0"
          />
          {stub}
        </div>
      </div>
    </div>
  )
}

export { Ticket }
