"use client"

import { useShell } from "@/components/shell/shell-provider"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { useModKey } from "@/hooks/use-platform"
import { jumpTargets, pageTitleOf } from "@/lib/navigation"
import { siteConfig } from "@/lib/site-config"

function Keys({ keys, then = false }: { keys: string[]; then?: boolean }) {
  return (
    <KbdGroup className="shrink-0">
      {keys.map((key, index) => (
        <span key={key + index} className="flex items-center gap-1">
          {then && index > 0 && <span className="text-caption text-muted-foreground">then</span>}
          <Kbd className="min-w-6">{key}</Kbd>
        </span>
      ))}
    </KbdGroup>
  )
}

function Row({ label, keys, then }: { label: string; keys: string[]; then?: boolean }) {
  return (
    <li className="flex items-center justify-between gap-4 py-1.5">
      <span className="text-body">{label}</span>
      <Keys keys={keys} then={then} />
    </li>
  )
}

/** Every shortcut the shell answers to (§10.1–§10.3, §10.6), with the platform's own modifier key. */
export function ShortcutsDialog() {
  const { isOpen, setOpen } = useShell()
  const mod = useModKey()

  return (
    <Dialog open={isOpen("shortcuts")} onOpenChange={(open) => setOpen("shortcuts", open)}>
      <DialogContent className="gap-5 rounded-xl bg-popover sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-h2">Keyboard shortcuts</DialogTitle>
          <DialogDescription>Work through {siteConfig.name} without leaving the keyboard.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <section aria-labelledby="shortcuts-general">
            <h3 id="shortcuts-general" className="pb-1 text-caption text-muted-foreground">
              General
            </h3>
            <ul className="divide-y">
              <Row label="Command palette" keys={[mod, "K"]} />
              <Row label="Toggle sidebar" keys={[mod, "B"]} />
              <Row label="Hide amounts" keys={[mod, "."]} />
              <Row label="Send to assistant" keys={[mod, "↵"]} />
              <Row label="Add a transaction (on Transactions)" keys={["N"]} />
              <Row label="This list" keys={["?"]} />
              <Row label="Close a panel" keys={["Esc"]} />
            </ul>
          </section>
          <section aria-labelledby="shortcuts-go">
            <h3 id="shortcuts-go" className="pb-1 text-caption text-muted-foreground">
              Go to
            </h3>
            <ul className="divide-y">
              {jumpTargets.map((item) => (
                <Row key={item.href} label={pageTitleOf(item)} keys={["G", item.jump.toUpperCase()]} then />
              ))}
            </ul>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  )
}

const releaseNotes = [
  "Command palette with pages, actions, records and recent pages",
  "Multi-entity switcher with per-entity currency",
  "Global period filter, kept in the link",
  "Privacy mode for screen sharing",
  "Approvals and alerts in the notification center",
  "Theme presets, fonts, density and content width",
]

/** Resources → Changelog: what this version brought. */
export function ChangelogDialog() {
  const { isOpen, setOpen } = useShell()
  return (
    <Dialog open={isOpen("changelog")} onOpenChange={(open) => setOpen("changelog", open)}>
      <DialogContent className="gap-4 rounded-xl bg-popover sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-h2">What&apos;s new</DialogTitle>
          <DialogDescription>
            {siteConfig.name} v{siteConfig.version}
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-2">
          {releaseNotes.map((note) => (
            <li key={note} className="flex gap-2.5 text-body">
              <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
              {note}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
