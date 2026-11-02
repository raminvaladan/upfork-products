"use client"

/**
 * Resolves a CSS colour token to sRGB for the APIs that can't read CSS: canvas-confetti, cobe, map layers. Next's CSS
 * build rewrites oklch() to lab() (UpFork lesson L-AJE7), so rather than parse strings this paints one pixel and reads
 * it back, which handles whatever the browser reports.
 */
export function tokenToRgb(token: string, element: Element = document.documentElement): [number, number, number] {
  const value = getComputedStyle(element).getPropertyValue(token).trim()
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context || !value) return [0, 0, 0]
  context.fillStyle = value
  context.fillRect(0, 0, 1, 1)
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}

export function tokenToHex(token: string, element?: Element) {
  return `#${tokenToRgb(token, element)
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`
}
