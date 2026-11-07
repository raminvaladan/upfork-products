/**
 * A chart's picture as a PNG, loaded when someone asks for it. An SVG drawn with CSS variables loses its colours once it leaves the page, so
 * each painted element's computed fill, stroke and text are written onto a copy first; the background is the page's own, so a dark chart
 * stays dark. Drawn at twice the size for a sharp picture.
 */
const PAINT = ["fill", "stroke", "stop-color", "opacity", "fill-opacity", "stroke-opacity", "stroke-width", "stroke-dasharray", "font-size", "font-family", "font-weight"] as const

function inlineStyles(source: Element, target: Element) {
  const computed = getComputedStyle(source)
  const style = PAINT.map((name) => `${name}:${computed.getPropertyValue(name)}`).join(";")
  target.setAttribute("style", style)
  const sourceChildren = source.children
  const targetChildren = target.children
  for (let index = 0; index < sourceChildren.length; index += 1) {
    const from = sourceChildren[index]
    const to = targetChildren[index]
    if (from && to) inlineStyles(from, to)
  }
}

export async function downloadSvgAsPng(svg: SVGSVGElement, name: string) {
  const box = svg.getBoundingClientRect()
  const copy = svg.cloneNode(true) as SVGSVGElement
  inlineStyles(svg, copy)
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  copy.setAttribute("width", String(box.width))
  copy.setAttribute("height", String(box.height))
  const markup = new XMLSerializer().serializeToString(copy)
  const image = new Image()
  image.decoding = "async"
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
  await image.decode()
  const scale = 2
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(box.width * scale)
  canvas.height = Math.round(box.height * scale)
  const context = canvas.getContext("2d")
  if (!context) return
  context.fillStyle = getComputedStyle(document.body).backgroundColor
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"))
  if (!blob) return
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
