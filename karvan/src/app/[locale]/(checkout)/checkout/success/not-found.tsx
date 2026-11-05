import { useTranslations } from "next-intl"

import { CheckoutHeader } from "@/components/site/checkout/checkout-header"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"

/** A reference that can't exist, in the checkout's own frame, answering 404. */
export default function NotFound() {
  const t = useTranslations("checkoutSuccess.badRef")
  return (
    <>
      <CheckoutHeader />
      <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden" data-success-bad-ref="">
        <div className="checkout-problem-plain">
          <h1 className="type-h2">{t("title")}</h1>
          <p className="type-body mt-2 max-w-[60ch] text-muted-foreground">{t("body")}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button className="h-11" nativeButton={false} render={<IntentLink href="/track-booking" />}>
              {t("track")}
            </Button>
            <Button variant="outline" className="h-11" nativeButton={false} render={<IntentLink href="/tours" />}>
              {t("tours")}
            </Button>
          </div>
        </div>
      </main>
    </>
  )
}
