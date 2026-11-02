import { notFound } from "next/navigation"

/** Any URL with no page of its own lands on the localized 404 (the proxy has already picked the locale). */
export default function CatchAll() {
  notFound()
}
