"use client"

import { useTranslations } from "next-intl"

import { Hero } from "./hero"
import { DsMessagesProvider, type DsMessages } from "./primitives"
import { SectionBrand } from "./section-brand"
import { SectionColour } from "./section-colour"
import { SectionData } from "./section-data"
import { SectionDirection } from "./section-direction"
import { SectionIcons } from "./section-icons"
import { SectionKit } from "./kit/section-kit"
import { SectionMotion } from "./section-motion"
import { SectionOverlays } from "./section-overlays"
import { SectionPhotography, type PhotographyProps } from "./section-photography"
import { SectionLayout, SectionShape } from "./section-shape"
import { SectionStates } from "./section-states"
import { SectionType } from "./section-type"
import { SideNav, TopBar } from "./shell"

/** The living style guide (brief §5.6): each later phase copies from what it shows. */
export function DesignSystemPage({ messages, photography }: { messages: DsMessages; photography: PhotographyProps }) {
  const t = useTranslations("designSystem.shell")
  return (
    <DsMessagesProvider value={messages}>
      <a
        href="#brand"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2"
      >
        {t("skip")}
      </a>
      <TopBar />
      <main>
        <Hero />
        <div className="container-marketing grid grid-cols-1 gap-x-10 xl:grid-cols-[12rem_minmax(0,1fr)]">
          <SideNav />
          <div className="min-w-0">
            <SectionBrand />
            <SectionColour />
            <SectionType />
            <SectionShape />
            <SectionLayout />
            <SectionMotion />
            <SectionStates />
            <SectionOverlays />
            <SectionData />
            <SectionIcons />
            <SectionPhotography {...photography} />
            <SectionDirection />
            <SectionKit />
          </div>
        </div>
      </main>
    </DsMessagesProvider>
  )
}
