import { getMessages } from "next-intl/server"

import type { Locale } from "./locales"

type Messages = Awaited<ReturnType<typeof getMessages>>

/**
 * The namespaces a client subtree needs, so a page ships its own strings rather than the whole dictionary. Each layout
 * wraps its client tree in a NextIntlClientProvider with exactly these (DECISIONS P1).
 */
export async function pickMessages<K extends keyof Messages>(namespaces: readonly K[], locale?: Locale) {
  const messages = await getMessages(locale ? { locale } : undefined)
  return Object.fromEntries(namespaces.map((key) => [key, messages[key]])) as Pick<Messages, K>
}
