import { Nfc, Snowflake } from "lucide-react"

import { hashSeed } from "@/lib/data/seed"
import { cn } from "@/lib/utils"
import type { Card, CardNetwork } from "@/types/finance"

/**
 * Card art (§12.8): a matte gradient by tier (globals.css `.card-art`), the network's wordmark, a contactless mark, an
 * outline chip, the number in Geist Mono, the holder and the expiry. The four networks are invented, and so are their
 * marks — simple shapes and type, nothing like a real network's logo.
 */

function NetworkMark({ network, className }: { network: CardNetwork; className?: string }) {
  const word = { Arcus: "ARCUS", Corda: "CORDA", Lumio: "lumio", Tessera: "TESSERA" }[network]
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)} aria-label={`${network} network`} role="img">
      <svg aria-hidden viewBox="0 0 20 20" className="size-4.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        {network === "Arcus" && <path d="M3 15a7 7 0 0 1 14 0" />}
        {network === "Corda" && (
          <>
            <path d="M4 15 9 5" />
            <path d="M8.5 15 13.5 5" />
            <path d="M13 15 18 5" />
          </>
        )}
        {network === "Lumio" && <circle cx="10" cy="10" r="5.5" />}
        {network === "Tessera" && (
          <>
            <path d="M10 2.5 17.5 10 10 17.5 2.5 10Z" strokeLinejoin="round" />
            <circle cx="10" cy="10" r="1.6" fill="currentColor" stroke="none" />
          </>
        )}
      </svg>
      <span className={cn("text-small leading-none font-semibold", network === "Lumio" ? "tracking-tight" : "tracking-[0.14em]")}>{word}</span>
    </span>
  )
}

/** A minimal outline chip. */
function ChipMark() {
  return (
    <svg aria-hidden viewBox="0 0 36 28" className="h-6 w-7.5 opacity-70" fill="none" stroke="currentColor" strokeWidth={1.25}>
      <rect x="0.75" y="0.75" width="34.5" height="26.5" rx="5" />
      <path d="M12 1v26M24 1v26M1 10h11M24 10h11M1 18h11M24 18h11" />
    </svg>
  )
}

const networkPrefix: Record<CardNetwork, string> = { Arcus: "7031", Corda: "7142", Lumio: "7253", Tessera: "7364" }

/** The full number and security code shown by "Reveal details" — invented, deterministic per card, ending in its last 4. */
export function revealedDetails(card: Card) {
  const seed = String(hashSeed(card.id, card.last4)).padStart(10, "0")
  const middle = `${seed.slice(0, 4)} ${seed.slice(4, 8)}`
  return { number: `${networkPrefix[card.network]} ${middle} ${card.last4}`, cvc: String(hashSeed(card.id, "cvc") % 900 + 100) }
}

export function CardArt({ card, revealed = false, className }: { card: Card; revealed?: boolean; className?: string }) {
  const details = revealed ? revealedDetails(card) : null
  const frozen = card.status === "frozen"
  return (
    <div data-tier={card.tier} className={cn("card-art flex flex-col justify-between p-[7%] select-none", className)} role="img" aria-label={`${card.nickname}, ${card.network} ${card.type} card ending ${card.last4}${frozen ? ", frozen" : ""}`}>
      <div className="flex items-start justify-between">
        <NetworkMark network={card.network} />
        <Nfc aria-hidden strokeWidth={1.75} className="size-5 rotate-0 opacity-80" />
      </div>
      <ChipMark />
      <div className="flex flex-col gap-2">
        <span className="font-mono text-[clamp(0.8125rem,2.6cqi,1rem)] tracking-[0.12em] whitespace-nowrap tabular-nums" aria-hidden>
          {details ? details.number : `•••• •••• •••• ${card.last4}`}
        </span>
        <span className="flex items-end justify-between gap-3 text-overline uppercase">
          <span className="truncate">{card.holder}</span>
          <span className="flex shrink-0 gap-3 tabular-nums">
            {details && <span>CVC {details.cvc}</span>}
            <span>{card.expiry}</span>
          </span>
        </span>
      </div>
      {frozen && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-(--card-art-frost) text-(--card-art-ink-dark) backdrop-blur-[3px]">
          <span className="flex size-10 items-center justify-center rounded-full bg-card/80 text-info-text shadow-sm">
            <Snowflake strokeWidth={1.75} className="size-5" />
          </span>
          <span className="text-caption font-semibold">Frozen</span>
        </span>
      )}
    </div>
  )
}
