import { Suspense } from "react"
import { ChevronRightIcon } from "lucide-react"
import { ChatLayout } from "@/components/chat/chat-layout"
import { ThemeToggle } from "@/components/theme-toggle"

export default function ChatPage() {
  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center justify-between gap-4 px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <span>Apps</span>
          <ChevronRightIcon aria-hidden className="size-3.5" />
          <span className="font-medium text-foreground" aria-current="page">
            Chat
          </span>
        </nav>
        <ThemeToggle />
      </header>
      <div className="min-h-0 flex-1 sm:px-4 sm:pb-4 lg:px-6 lg:pb-6">
        <Suspense>
          <ChatLayout />
        </Suspense>
      </div>
    </div>
  )
}
