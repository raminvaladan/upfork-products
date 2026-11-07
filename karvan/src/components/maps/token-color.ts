/** A design token as a colour a map understands: it can't read `var()` (UpFork L-W0AP), and the CSS build leaves `lab()` a map parser doesn't take (L-AJE7). Light on purpose, so a caller can use it without the map's 452 KB (P7a). */
export function tokenColor(name: string, alpha = 1) {
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  if (!probe || !value) return "rgb(120,120,120)"
  probe.fillStyle = value
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data
  return `rgba(${r},${g},${b},${alpha})`
}
