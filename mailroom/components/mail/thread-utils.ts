import { toast } from "sonner"
import { fullDate } from "./format"
import type { Person, Thread } from "./types"

/** The address of a conversation: this page with ?folder=…&id=…, other query parameters kept. */
export function threadLink(thread: Thread): string {
  const url = new URL(window.location.href)
  url.searchParams.set("folder", thread.folder)
  url.searchParams.delete("label")
  url.searchParams.set("id", thread.id)
  return url.toString()
}

export async function copyThreadLink(thread: Thread) {
  try {
    await navigator.clipboard.writeText(threadLink(thread))
    toast("Link to conversation copied")
  } catch {
    toast.error("Couldn't copy the link")
  }
}

export async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast(done)
  } catch {
    toast.error("Couldn't copy to the clipboard")
  }
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string)

/** Prints one conversation on its own, in a clean printable layout. */
export function printThread(thread: Thread, people: Record<string, Person>, me: Person) {
  const name = (id: string) => (id === me.id ? `${me.name} <${me.email}>` : people[id] ? `${people[id].name} <${people[id].email}>` : id)
  const messages = thread.messages
    .map((m) => {
      const body =
        m.html ??
        `<p>${escape(m.text)
          .replace(/\n{2,}/g, "</p><p>")
          .replace(/\n/g, "<br>")}</p>`
      const files = m.attachments?.length ? `<p class="meta">Attachments: ${m.attachments.map((a) => escape(a.name)).join(", ")}</p>` : ""
      return `<article>
        <p class="meta"><strong>${escape(name(m.from))}</strong><br>To: ${escape(m.to.map(name).join(", "))}${
          m.cc?.length ? `<br>Cc: ${escape(m.cc.map(name).join(", "))}` : ""
        }<br>${escape(fullDate(m.date))}</p>
        <div class="body">${body}</div>${files}
      </article>`
    })
    .join("")
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escape(thread.subject)}</title><style>
    body{font:14px/1.6 ui-sans-serif,system-ui,sans-serif;color:#0a0a0a;margin:40px;max-width:72ch}
    h1{font-size:20px;letter-spacing:-.01em;margin:0 0 4px}
    .count{color:#737373;margin:0 0 24px}
    article{border-top:1px solid #e5e5e5;padding:16px 0}
    .meta{color:#737373;font-size:12px;margin:0 0 12px}.meta strong{color:#0a0a0a;font-size:14px}
    .body p{margin:0 0 10px}
  </style></head><body><h1>${escape(thread.subject)}</h1><p class="count">${thread.messages.length} ${
    thread.messages.length === 1 ? "message" : "messages"
  }</p>${messages}</body></html>`

  const frame = document.createElement("iframe")
  frame.setAttribute("aria-hidden", "true")
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden"
  document.body.appendChild(frame)
  const doc = frame.contentDocument
  if (!doc || !frame.contentWindow) return frame.remove()
  doc.open()
  doc.write(html)
  doc.close()
  frame.contentWindow.focus()
  frame.contentWindow.print()
  setTimeout(() => frame.remove(), 1000)
}
