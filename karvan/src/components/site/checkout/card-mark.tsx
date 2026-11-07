import { CreditCard } from "lucide-react"

import { BrandMark, type BrandMarkName } from "@/components/icons/marks"
import type { CardBrand } from "@/lib/site/card"
import { cn } from "@/lib/utils"

const MARK_OF: Partial<Record<CardBrand, BrandMarkName>> = { visa: "visa", mastercard: "mastercard", amex: "americanexpress" }

/**
 * P1's single-colour marks (DECISIONS P1.16): they take the text colour, so the card brand is named and nothing here wears another
 * company's livery. A brand without a mark gets the card icon; its name is in the sentence for a screen reader. In a file of its own so a
 * page that draws a saved card doesn't carry the card form (LESSONS P6a.3).
 */
export function CardMark({ brand, className }: { brand: CardBrand; className?: string }) {
  const mark = MARK_OF[brand]
  return mark ? <BrandMark name={mark} className={className} /> : <CreditCard aria-hidden="true" className={cn("opacity-70", className)} />
}
