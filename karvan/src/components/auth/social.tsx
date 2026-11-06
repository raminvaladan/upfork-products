"use client"

import { useTranslations } from "next-intl"
import { lazy, Suspense, useRef, useState } from "react"

import { SignInMark } from "@/components/icons/marks/sign-in"

const PROVIDERS = ["google", "apple", "facebook"] as const
export type Provider = (typeof PROVIDERS)[number]

const loadStep = () => import("./social-step")
const SocialStep = lazy(loadStep)

/**
 * Google, Apple and Facebook, as our own buttons with only their marks, and our own step behind each (DECISIONS P5b.5): it says what a
 * live site would do here, that this demo doesn't contact anyone, and signs in as the demo traveler. No script, no SDK, nothing that
 * looks like their account chooser, sheet or dialog. The step's dialog loads when a button is first pointed at, focused or pressed.
 */
export function SocialSignIn({ mode, next }: { mode: "in" | "up"; next: string | null }) {
  const t = useTranslations("auth.social")
  const [provider, setProvider] = useState<Provider | null>(null)
  const [wanted, setWanted] = useState(false)
  const opener = useRef<HTMLElement | null>(null)
  return (
    <>
      <div className="auth-social" data-social="">
        {PROVIDERS.map((id) => (
          <button
            key={id}
            type="button"
            className="auth-social-button"
            data-social-provider={id}
            onPointerEnter={() => void loadStep()}
            onFocus={() => void loadStep()}
            onClick={(event) => {
              opener.current = event.currentTarget
              setWanted(true)
              setProvider(id)
            }}
          >
            <SignInMark name={id} className="size-4.5" />
            {t(mode === "in" ? "continue" : "signUp", { name: t(`names.${id}`) })}
          </button>
        ))}
      </div>
      {wanted ? (
        <Suspense fallback={null}>
          <SocialStep provider={provider} mode={mode} next={next} opener={opener} onClose={() => setProvider(null)} />
        </Suspense>
      ) : null}
    </>
  )
}
