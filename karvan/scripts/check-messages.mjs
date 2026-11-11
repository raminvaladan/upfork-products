#!/usr/bin/env node
/**
 * Keeps the two dictionaries in step (brief §13): every key in both files, the same ICU arguments in both, no empty
 * string, and Persian text actually in Persian. Also reports how far the `routes` namespace has come (P3 fills it).
 *
 *   node scripts/check-messages.mjs        (pnpm check:messages)
 */
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const read = (name) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../messages/${name}.json`, import.meta.url)), "utf8"))
const flatten = (value, prefix = "", out = {}) => {
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (child && typeof child === "object") flatten(child, path, out)
    else out[path] = child
  }
  return out
}

const en = flatten(read("en"))
const fa = flatten(read("fa"))
// The ICU arguments in a message: "{name}", "{name, number}", and those inside plural and select branches. A branch's own text ("{Ends today}")
// isn't an argument, and a language may use an argument in fewer branches, so it's the set that must match.
function collectArgs(text, found) {
  let i = 0
  const readUntil = (stops) => {
    const start = i
    while (i < text.length && !stops.includes(text[i])) i++
    return text.slice(start, i).trim()
  }
  const skipBraced = () => {
    let depth = 1
    const start = i
    while (i < text.length && depth > 0) {
      if (text[i] === "{") depth++
      if (text[i] === "}") depth--
      i++
    }
    return text.slice(start, i - 1)
  }
  while (i < text.length) {
    if (text[i++] !== "{") continue
    const name = readUntil(",}")
    if (name) found.add(name)
    if (text[i++] === "}") continue
    const type = readUntil(",}")
    if (text[i++] === "}") continue
    if (type !== "plural" && type !== "select" && type !== "selectordinal") {
      skipBraced()
      continue
    }
    while (i < text.length) {
      readUntil("{}")
      if (text[i] === "}") {
        i++
        break
      }
      i++
      collectArgs(skipBraced(), found)
    }
  }
  return found
}
const argsOf = (text) => [...collectArgs(String(text), new Set())].sort().join(",")
const problems = []

for (const key of Object.keys(en)) {
  if (!(key in fa)) problems.push(`fa is missing ${key}`)
  else if (argsOf(en[key]) !== argsOf(fa[key]))
    problems.push(`${key}: arguments differ (${argsOf(en[key])} vs ${argsOf(fa[key])})`)
  if (en[key] === "") problems.push(`en ${key} is empty`)
}
for (const key of Object.keys(fa)) {
  if (!(key in en)) problems.push(`en is missing ${key}`)
  if (fa[key] === "") problems.push(`fa ${key} is empty`)
}

// A Persian string with no Persian letter was left untranslated. Names and codes opt out through this list, and so do the examples in an
// English field (P7c's builder: its English inputs keep English placeholders whatever the page's language).
const latinAllowed = /^(adminBuilder\.(basics\.(namePlaceholder|summaryPlaceholder)|media\.altPlaceholder|itinerary\.titlePlaceholder|seo\.titlePlaceholder)$|checkout\.(travelers\.placeholders\.(givenName|familyName|passport)|card\.(namePlaceholder|expiryPlaceholder|previewName|previewExpiry)|wallet\.names\.|payment\.onDate|payment\.methods\.(paypal|apple_pay|google_pay|usdt)|billing\.namePlaceholder)|checkoutFailed\.wallets\.|designSystem\.(type\.fonts\.|tokens\.names\.)|common\.brandNames\.|customizer\.latinFonts\.|routes\.(adminSettingsApi|systemSitemapXml|systemRobots)$|footer\.copyright$|search\.when\.flexRange$|auth\.social\.names\.|auth\.verify\.app\.|adminBookings\.actions\.(methods\.(paypal|usdt)|referencePlaceholder)$|adminDepartures\.manifest\.(csvExport|pdfExport)$)/
for (const [key, value] of Object.entries(fa)) {
  if (latinAllowed.test(key) || String(value).includes("@")) continue
  if (/[a-zA-Z]/.test(String(value)) && !/[؀-ۿ]/.test(String(value)) && String(value) === String(en[key])) {
    problems.push(`fa ${key} looks untranslated: ${value}`)
  }
}

if (problems.length) {
  console.error(problems.join("\n"))
  console.error(`\n${problems.length} message problem(s).`)
  process.exit(1)
}
const routes = Object.keys(en).filter((key) => key.startsWith("routes.")).length
console.log(
  `Messages: ${Object.keys(en).length} keys in en and fa, same keys and arguments. routes namespace: ${routes} of 130 (P3 fills it).`,
)
