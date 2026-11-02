"use client"

import { motion, useReducedMotion, type Variants } from "motion/react"

import { DURATION, EASE, RISE, STAGGER } from "@/lib/motion"

const riseVariants: Variants = {
  hidden: { opacity: 0, y: RISE },
  shown: { opacity: 1, y: 0, transition: { duration: DURATION.cinematic, ease: EASE } },
}
const fadeVariants: Variants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: DURATION.slow } },
}

type RevealProps = React.ComponentProps<typeof motion.div> & { delay?: number }

/** Scroll reveal (brief §5.5): fade + 12 px rise, once. With reduced motion it only fades. */
export function Reveal({ delay = 0, children, ...props }: RevealProps) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-8% 0px" }}
      variants={reduced ? fadeVariants : riseVariants}
      transition={{ delay }}
      {...props}
    >
      {children}
    </motion.div>
  )
}

/** Children (each a RevealItem) come in one after another, 50 ms apart. */
export function RevealGroup({ children, ...props }: React.ComponentProps<typeof motion.div>) {
  return (
    <motion.div
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-8% 0px" }}
      variants={{ shown: { transition: { staggerChildren: STAGGER } } }}
      {...props}
    >
      {children}
    </motion.div>
  )
}

export function RevealItem({ children, ...props }: React.ComponentProps<typeof motion.div>) {
  const reduced = useReducedMotion()
  return (
    <motion.div variants={reduced ? fadeVariants : riseVariants} {...props}>
      {children}
    </motion.div>
  )
}
