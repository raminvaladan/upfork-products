"use client"

import { Mail, MessageCircle, MessagesSquare, Phone, Video } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useRef, useState } from "react"

import { openPanel, preloadPanel } from "@/components/site/panels/open"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { useNow } from "@/lib/clock-react"
import { deskState, timeIn } from "@/lib/site/contact"
import { formatDay } from "@/lib/format"
import { cn } from "@/lib/utils"

const VideoSlots = dynamic(() => import("./video-slots").then((module) => module.VideoSlots), { ssr: false, loading: () => <Skeleton className="fixed inset-x-4 top-1/4 z-50 mx-auto h-96 max-w-lg rounded-card" /> })
const preloadSlots = () => {
  void import("./video-slots")
}

const { company } = siteConfig

/** The honest line: inside its hours or not, and how long a reply takes. It can't say anyone's at a keyboard, so nothing says "online now". The first paint leaves out the part only a browser's clock knows, in a box that keeps its height. */
export function ResponseLine() {
  const t = useTranslations("contact.ui")
  const locale = useLocale() as Locale
  const now = useNow()
  const desk = now === null ? null : deskState(now)
  return (
    <div className="contact-response">
      <p>{t("replyOnly")}</p>
      <p className="contact-desk" data-response-line={desk ? (desk.open ? "open" : "closed") : ""}>
        {desk ? (
          <>
            <span className="contact-response-dot" data-open={desk.open ? "" : undefined} aria-hidden="true" />
            <span>{desk.open ? t("deskOpen", { time: timeIn(locale, desk.closesAt, company.hours.zone) }) : t("deskClosed", { day: formatDay(locale, desk.opensDay, "weekday"), time: timeIn(locale, desk.opensAt, company.hours.zone) })}</span>
          </>
        ) : null}
      </p>
    </div>
  )
}

/** Five cards at one height, each with one clear action. The concierge is P3's panel, and the video slots arrive on intent. */
export function ContactOptions() {
  const t = useTranslations("contact.ui")
  const locale = useLocale() as Locale
  const [slots, setSlots] = useState(false)
  const [ever, setEver] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const whatsapp = `https://wa.me/${company.whatsapp.replace(/\D/g, "")}`
  const link = cn(buttonVariants({ variant: "outline" }), "mt-auto h-11 w-full")
  return (
    <>
      <ul className="contact-options" data-contact-options="">
        <li className="contact-option" data-option="call">
          <span className="help-category-icon">
            <Phone aria-hidden="true" className="size-5" />
          </span>
          <h3 className="type-h5">{t("callTitle")}</h3>
          <p className="type-body-sm text-muted-foreground">{t("callBody")}</p>
          <a href={`tel:${company.phone.replace(/\s/g, "")}`} className={link}>
            <span dir="ltr">{company.phone}</span>
          </a>
        </li>
        <li className="contact-option" data-option="whatsapp">
          <span className="help-category-icon">
            <MessageCircle aria-hidden="true" className="size-5" />
          </span>
          <h3 className="type-h5">{t("whatsappTitle")}</h3>
          <p className="type-body-sm text-muted-foreground">{t("whatsappBody")}</p>
          <a href={whatsapp} target="_blank" rel="noreferrer" className={link}>
            {t("whatsappButton")}
          </a>
        </li>
        <li className="contact-option" data-option="email">
          <span className="help-category-icon">
            <Mail aria-hidden="true" className="size-5" />
          </span>
          <h3 className="type-h5">{t("emailTitle")}</h3>
          <p className="type-body-sm text-muted-foreground">{t("emailBody")}</p>
          <a href={`mailto:${company.email}`} className={link}>
            <span dir="ltr">{company.email}</span>
          </a>
        </li>
        <li className="contact-option" data-option="chat">
          <span className="help-category-icon">
            <MessagesSquare aria-hidden="true" className="size-5" />
          </span>
          <h3 className="type-h5">{t("chatTitle")}</h3>
          <p className="type-body-sm text-muted-foreground">{t("chatBody")}</p>
          <Button type="button" variant="outline" className="mt-auto h-11 w-full" data-open-concierge="" onPointerEnter={() => preloadPanel("concierge", locale)} onClick={() => void openPanel("concierge", locale)}>
            {t("chatButton")}
          </Button>
        </li>
        <li className="contact-option" data-option="video">
          <span className="help-category-icon">
            <Video aria-hidden="true" className="size-5" />
          </span>
          <h3 className="type-h5">{t("videoTitle")}</h3>
          <p className="type-body-sm text-muted-foreground">{t("videoBody")}</p>
          <Button
            ref={opener}
            type="button"
            className="mt-auto h-11 w-full"
            data-open-slots=""
            onPointerEnter={preloadSlots}
            onFocus={preloadSlots}
            onClick={() => {
              setEver(true)
              setSlots(true)
            }}
          >
            {t("videoButton")}
          </Button>
        </li>
      </ul>
      {ever ? <VideoSlots open={slots} onOpenChange={setSlots} returnTo={opener} /> : null}
    </>
  )
}
