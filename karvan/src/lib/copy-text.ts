/**
 * Two ways to copy, then an honest failure. `navigator.clipboard` exists only on https or localhost, so on a LAN review link it's undefined and the promise never gets to reject:
 * the old `execCommand` still works there. When both fail (a blocked permission, a policy), the caller says so, and nothing celebrates.
 */
export async function copyText(text: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Falls through to the older way.
  }
  try {
    const area = document.createElement("textarea")
    area.value = text
    area.setAttribute("readonly", "")
    area.style.position = "fixed"
    area.style.opacity = "0"
    document.body.append(area)
    area.select()
    const done = document.execCommand("copy")
    area.remove()
    return done
  } catch {
    return false
  }
}
