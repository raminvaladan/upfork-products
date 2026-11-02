import { NextIntlClientProvider } from "next-intl"

import { pickMessages } from "@/lib/i18n/messages"

import { TripSearchClient } from "./trip-search-console"

/** What a page embeds: `<TripSearchConsole />` inside the (site) layout. It brings its own strings, so pages without it don't pay for them. */
export async function TripSearchConsole() {
  return (
    <NextIntlClientProvider messages={await pickMessages(["common", "shell", "search"])}>
      <TripSearchClient />
    </NextIntlClientProvider>
  )
}
