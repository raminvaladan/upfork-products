import { CheckoutSkeleton } from "@/components/site/checkout/checkout-skeleton"

/** What a click on Reserve shows while the server reads the book: the page's own frame, so nothing moves when the page arrives. */
export default function Loading() {
  return <CheckoutSkeleton />
}
