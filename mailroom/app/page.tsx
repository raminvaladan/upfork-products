import { Mail } from "@/components/mail"
import { ThemeSwitch } from "./theme-switch"

export default function Page() {
  return (
    <main className="flex h-dvh flex-col bg-muted/40 md:gap-4 md:p-4 lg:p-6 dark:bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-background px-4 md:h-auto md:border-0 md:bg-transparent md:px-1">
        <div className="min-w-0">
          <h1 className="text-base font-semibold tracking-tight md:text-xl">Mail</h1>
          <p className="hidden truncate text-sm text-muted-foreground md:block">
            Mailroom: a complete email client for React and shadcn/ui. Press{" "}
            <kbd className="rounded-sm bg-muted px-1 font-mono text-xs">?</kbd> for shortcuts.
          </p>
        </div>
        <ThemeSwitch />
      </header>
      <div className="min-h-0 flex-1">
        <Mail urlState storageKey="mailroom-demo" />
      </div>
    </main>
  )
}
