"use client"

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react"

/** How far ahead of the viewport a section starts loading: a fast wheel covers about 900 px before a chunk this small arrives. */
const AHEAD = "1200px 0px"

/**
 * The server's HTML stays on screen and the code arrives as it comes near (brief: "in-view dynamic imports"). `children` is what the server rendered, kept in place and never
 * remounted, so nothing flashes and a section can't be blank; the loaded enhancer mounts beside it and takes `root`, the element around that HTML. A failed import costs the
 * enhancements, not the section, and the next approach tries again. Pass `when` to keep a piece off a device it isn't for: the phone never asks for the globe.
 */
export function lazyInView<P extends object>(importer: () => Promise<ComponentType<P & { root: HTMLElement }>>, options: { when?: () => boolean; ahead?: string } = {}) {
  let loaded: ComponentType<P & { root: HTMLElement }> | null = null
  return function InView({ children, className, ...props }: P & { children?: ReactNode; className?: string }) {
    const box = useRef<HTMLDivElement>(null)
    const [Enhancer, setEnhancer] = useState(() => loaded)
    const [root, setRoot] = useState<HTMLElement | null>(null)

    useEffect(() => {
      const element = box.current
      if (!element) return
      setRoot(element)
      if (Enhancer || options.when?.() === false) return
      let live = true
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          void importer()
            .then((component) => {
              loaded = component
              if (live) setEnhancer(() => component)
              observer.disconnect()
            })
            .catch(() => undefined)
        },
        { rootMargin: options.ahead ?? AHEAD },
      )
      observer.observe(element)
      return () => {
        live = false
        observer.disconnect()
      }
    }, [Enhancer])

    return (
      <div ref={box} className={className}>
        {children}
        {Enhancer && root ? <Enhancer {...(props as unknown as P)} root={root} /> : null}
      </div>
    )
  }
}
