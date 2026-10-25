"use client"

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react"

export interface SignaturePadHandle {
  clear: () => void
}

/** A canvas signature pad driven by pointer events (finger, pen or mouse). Reports whether there's ink. */
export const SignaturePad = forwardRef<SignaturePadHandle, { onInk: (has: boolean) => void; label: string; className?: string }>(function SignaturePad({ onInk, label, className }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const last = useRef<{ x: number; y: number } | null>(null)
  const inked = useRef(false)

  const setup = () => {
    const c = canvas.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    const r = c.getBoundingClientRect()
    c.width = Math.round(r.width * dpr)
    c.height = Math.round(r.height * dpr)
    const ctx = c.getContext("2d")!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    ctx.lineWidth = 2.2
    ctx.strokeStyle = getComputedStyle(c).color
  }

  useEffect(() => {
    setup()
    const ro = new ResizeObserver(() => {
      // Resizing clears the bitmap; keep it simple and ask for a fresh signature.
      setup()
      if (inked.current) {
        inked.current = false
        onInk(false)
      }
    })
    if (canvas.current) ro.observe(canvas.current)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useImperativeHandle(ref, () => ({
    clear: () => {
      const c = canvas.current
      if (!c) return
      c.getContext("2d")!.clearRect(0, 0, c.width, c.height)
      inked.current = false
      onInk(false)
    },
  }))

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={label}
      className={className}
      style={{ touchAction: "none" }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        drawing.current = true
        const p = point(e)
        last.current = p
        const ctx = e.currentTarget.getContext("2d")!
        ctx.strokeStyle = getComputedStyle(e.currentTarget).color
        ctx.beginPath()
        ctx.arc(p.x, p.y, 1.1, 0, Math.PI * 2)
        ctx.fillStyle = ctx.strokeStyle
        ctx.fill()
      }}
      onPointerMove={(e) => {
        if (!drawing.current || !last.current) return
        const p = point(e)
        const ctx = e.currentTarget.getContext("2d")!
        ctx.beginPath()
        ctx.moveTo(last.current.x, last.current.y)
        ctx.lineTo(p.x, p.y)
        ctx.stroke()
        last.current = p
        if (!inked.current) {
          inked.current = true
          onInk(true)
        }
      }}
      onPointerUp={() => {
        drawing.current = false
        last.current = null
      }}
      onPointerCancel={() => {
        drawing.current = false
        last.current = null
      }}
    />
  )
})
