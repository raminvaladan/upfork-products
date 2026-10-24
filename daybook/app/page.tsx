import { ChevronRightIcon } from "lucide-react"
import { EventCalendar } from "@/components/calendar/event-calendar"
import { ThemeToggle } from "@/components/theme-toggle"

export default function CalendarPage() {
  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center justify-between gap-4 px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <span>Apps</span>
          <ChevronRightIcon aria-hidden className="size-3.5" />
          <span className="font-medium text-foreground" aria-current="page">
            Calendar
          </span>
        </nav>
        <ThemeToggle />
      </header>
      <main className="min-h-0 flex-1 sm:px-4 sm:pb-4 lg:px-6 lg:pb-6">
        <h1 className="sr-only">Calendar</h1>
        <EventCalendar />
      </main>
    </div>
  )
}
