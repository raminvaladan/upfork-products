/** True on Apple keyboards, where ⌘ takes Ctrl's place. */
export function isMac(): boolean {
  return typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
}

/** The modifier key's name as printed on this keyboard. */
export function modKey(): string {
  return isMac() ? "⌘" : "Ctrl"
}
