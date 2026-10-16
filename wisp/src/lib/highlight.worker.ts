/// <reference lib="webworker" />
// Highlights code off the main thread, so compiling a grammar never stalls scrolling or typing.
import { renderHtml } from "./shiki"

type Request = { id: number; code: string; lang: string }

self.onmessage = async (event: MessageEvent<Request>) => {
  const { id, code, lang } = event.data
  let html: string | null = null
  try {
    html = await renderHtml(code, lang)
  } catch {}
  self.postMessage({ id, html })
}
