import { getMessages } from "next-intl/server"
import type { ReactNode } from "react"

import { LazyIntl } from "@/components/site/lazy"

type Tree = { [key: string]: Tree | string }

/** Copies `a.b.c` out of the messages into the same place in `into`. */
function pick(all: Tree, path: string, into: Tree) {
  const parts = path.split(".")
  let from: Tree | string | undefined = all
  let to = into
  parts.forEach((part, index) => {
    from = typeof from === "object" ? from[part] : undefined
    if (from === undefined) throw new Error(`No messages at ${path}`)
    if (index === parts.length - 1) to[part] = from
    else to = (to[part] ??= {}) as Tree
  })
}

/** What every account page's own part reads under `account`: the door (`AccountGate`'s staff notice and retry), and booking statuses. */
const BASE = ["account.staff", "account.failed", "account.status"]

/**
 * A P6b page's own words on top of the layout's (P6b, "Weight"). The layout sends the shell's and P6a's pages' messages to every account
 * page; each of P6b's pages adds only what its own part reads, so no page carries the others' words in its document. `LazyIntl` merges
 * at the top level, so a namespace named here (`account`, `checkout`) replaces the layout's in this part: `names` lists everything under
 * it that the part reads.
 */
export async function PageMessages({ names, children }: { names: readonly string[]; children: ReactNode }) {
  const all = (await getMessages()) as unknown as Tree
  const messages: Tree = {}
  for (const name of [...BASE, ...names]) pick(all, name, messages)
  return <LazyIntl messages={messages as never}>{children}</LazyIntl>
}
