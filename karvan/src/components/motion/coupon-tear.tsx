"use client"

import { Check, Copy } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { useRef, useState } from "react"

import { fireConfetti } from "@/components/motion/confetti"
import { cn } from "@/lib/utils"

type CouponTearProps = {
  code: string
  title: string
  copyLabel: string
  copiedLabel: string
  className?: string
}

/**
 * Coupon with a tear-off stub (brief §5.5): copying the code tears the stub away along the perforation, then it slides
 * back so the coupon can be copied again. The code is an LTR island in every language. Reduced motion: a cross-fade.
 */
export function CouponTear({ code, title, copyLabel, copiedLabel, className }: CouponTearProps) {
  const reduced = useReducedMotion()
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      // The label still confirms the action; a denied clipboard only costs the paste.
    }
    setCopied(true)
    void fireConfetti({ particleCount: 40, y: 0.7 })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2200)
  }

  const tear = reduced
    ? { opacity: copied ? 0.35 : 1 }
    : copied
      ? { rotate: 9, y: 18, opacity: 0, transition: { duration: 0.55, ease: [0.3, 0, 0.3, 1] as const } }
      : { rotate: 0, y: 0, opacity: 1, transition: { duration: 0.4, ease: [0.2, 0.8, 0.2, 1] as const } }

  return (
    <div className={cn("ticket-shadow relative", className)}>
      <div className="grid min-h-28 grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 flex-col justify-center gap-1 rounded-s-card bg-card [mask-image:radial-gradient(circle_0.625rem_at_100%_0,transparent_97%,black_100%),radial-gradient(circle_0.625rem_at_100%_100%,transparent_97%,black_100%)] [mask-composite:intersect] p-5 rtl:[mask-image:radial-gradient(circle_0.625rem_at_0_0,transparent_97%,black_100%),radial-gradient(circle_0.625rem_at_0_100%,transparent_97%,black_100%)]">
          <span className="type-caption text-muted-foreground">{title}</span>
          <bdi dir="ltr" className="font-mono text-lg font-medium tracking-wide">
            {code}
          </bdi>
          <span
            aria-live="polite"
            className={cn("type-caption text-success-text transition-opacity", copied ? "opacity-100" : "opacity-0")}
          >
            {copied ? copiedLabel : " "}
          </span>
        </div>
        <motion.button
          type="button"
          onClick={copy}
          animate={tear}
          whileTap={reduced ? undefined : { scale: 0.97 }}
          aria-label={`${copyLabel}: ${code}`}
          className="grid w-24 origin-[50%_0] content-center justify-items-center gap-1 rounded-e-card bg-primary [mask-image:radial-gradient(circle_0.625rem_at_0_0,transparent_97%,black_100%),radial-gradient(circle_0.625rem_at_0_100%,transparent_97%,black_100%)] [mask-composite:intersect] p-3 text-center text-sm font-medium text-primary-foreground rtl:origin-[50%_0] rtl:[mask-image:radial-gradient(circle_0.625rem_at_100%_0,transparent_97%,black_100%),radial-gradient(circle_0.625rem_at_100%_100%,transparent_97%,black_100%)]"
        >
          {copied ? <Check className="size-5" /> : <Copy className="size-5" />}
          <span>{copyLabel}</span>
        </motion.button>
      </div>
    </div>
  )
}
