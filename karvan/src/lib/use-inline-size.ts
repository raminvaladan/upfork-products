"use client"

import { useLayoutEffect, useState, type RefObject } from "react"

/** Measures an element's inline size: card mode follows the table's own column, so a folded sidebar or a rail changes it. */
export function useInlineSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState<number | null>(null)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    setSize(element.getBoundingClientRect().width)
    const observer = new ResizeObserver(([entry]) => entry && setSize(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return size
}
