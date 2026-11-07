/** The diff review's maths, apart from its dialog so a page or a test can take it alone. */
export type Change = { path: string; label: string; before: string; after: string }

const flatten = (value: unknown, prefix = "", out: Record<string, unknown> = {}) => {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) flatten(child, prefix ? `${prefix}.${key}` : key, out)
  } else out[prefix] = value
  return out
}
const shown = (value: unknown) => (value === null || value === undefined || value === "" ? "" : Array.isArray(value) ? value.join(", ") : typeof value === "boolean" ? (value ? "✓" : "✗") : String(value))

/** Every field whose value differs, in the form's order, worded by `label` and `format`. */
export function diffValues(before: unknown, after: unknown, label: (path: string) => string, format: (path: string, value: unknown) => string = (_, value) => shown(value)): Change[] {
  const a = flatten(before)
  const b = flatten(after)
  const paths = [...new Set([...Object.keys(a), ...Object.keys(b)])]
  return paths.filter((path) => JSON.stringify(a[path] ?? null) !== JSON.stringify(b[path] ?? null)).map((path) => ({ path, label: label(path), before: format(path, a[path]), after: format(path, b[path]) }))
}
