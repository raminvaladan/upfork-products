"use client"

import { motion, useReducedMotion } from "motion/react"

import { DURATION, EASE, RISE } from "@/lib/motion"

/** "Journeys, *beautifully* orchestrated." The word between stars is the one emphasised word of a headline (brief §5.2). */
export function parseEmphasis(text: string) {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const match = word.match(/^\*(.+)\*([^*]*)$/)
      return match ? { word: match[1], tail: match[2], em: true } : { word, tail: "", em: false }
    })
}

/** A headline with its emphasised word, no animation. */
export function EmphasisText({ text }: { text: string }) {
  const words = parseEmphasis(text)
  return (
    <>
      {words.map(({ word, tail, em }, index) => (
        <span key={index}>
          {em ? <em className="type-em">{word}</em> : word}
          {tail}
          {index < words.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  )
}

type WordRevealProps = {
  text: string
  /** Seconds between words. */
  stagger?: number
  delay?: number
  className?: string
  /** Replay by changing the key from outside; `inView` waits for the scroll position. */
  inView?: boolean
}

/**
 * Word-by-word headline reveal (brief §5.5). Words, never letters: splitting a Persian word would break its joined
 * letters. The whole sentence stays readable to assistive tech through the label; reduced motion shows it at once.
 */
export function WordReveal({ text, stagger = 0.07, delay = 0, className, inView = false }: WordRevealProps) {
  const reduced = useReducedMotion()
  const words = parseEmphasis(text)
  const label = text.replace(/\*/g, "")
  if (reduced) {
    return (
      <span className={className}>
        <EmphasisText text={text} />
      </span>
    )
  }
  const trigger = inView ? { whileInView: "shown", viewport: { once: true, margin: "-8% 0px" } } : { animate: "shown" }
  return (
    <motion.span
      role="text"
      aria-label={label}
      className={className}
      initial="hidden"
      {...trigger}
      transition={{ staggerChildren: stagger, delayChildren: delay }}
    >
      {words.map(({ word, tail, em }, index) => (
        <span key={index} aria-hidden="true">
          <motion.span
            className="inline-block"
            variants={{
              hidden: { opacity: 0, y: RISE * 2 },
              shown: { opacity: 1, y: 0, transition: { duration: DURATION.cinematic, ease: EASE } },
            }}
          >
            {em ? <em className="type-em">{word}</em> : word}
            {tail}
          </motion.span>
          {index < words.length - 1 ? " " : ""}
        </span>
      ))}
    </motion.span>
  )
}
