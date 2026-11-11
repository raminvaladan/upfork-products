const ALLOWED = new Set(["p", "br", "strong", "em", "b", "i", "ul", "ol", "li"])

/**
 * What the console's rich text may keep (P7c's day descriptions, P7f's journal): paragraphs, bold, italics and lists, and no attribute but
 * `dir`. Run when the builder writes and again when a page draws it, so nothing else ever reaches `dangerouslySetInnerHTML`.
 */
export function sanitizeRich(html: string) {
  return html
    .replace(/<(script|style|iframe|object|embed|template)[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (tag, name, rest) => {
      const lower = String(name).toLowerCase()
      if (!ALLOWED.has(lower)) return ""
      if (tag.startsWith("</")) return `</${lower}>`
      const dir = /\sdir="(rtl|ltr|auto)"/i.exec(String(rest))?.[1]
      return `<${lower}${dir ? ` dir="${dir.toLowerCase()}"` : ""}>`
    })
}
