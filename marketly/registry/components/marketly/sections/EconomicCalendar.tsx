import { Flag } from "@/components/marketly/ui/Flag";
import { SectionHeading } from "@/components/marketly/ui/SectionHeading";
import { SeeAllLink } from "@/components/marketly/ui/SeeAllLink";
import { Skeleton } from "@/components/marketly/ui/Skeleton";
import { sections } from "@/lib/marketly/data/copy";
import type { CalendarEvent } from "@/lib/marketly/data/types";
import { cn } from "@/lib/utils";

/** "Economic Calendar ›": rows grouped by day with time, flag, event, importance dots and three figures. */
export function EconomicCalendar({ events, loading = false }: { events: CalendarEvent[]; loading?: boolean }) {
  const days = Array.from(new Set(events.map((e) => e.day)));
  return (
    <div>
      <SectionHeading as="h3" href={sections.economicCalendar.href}>
        {sections.economicCalendar.title}
      </SectionHeading>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-start">
          <thead>
            <tr className="text-legal font-normal text-fg-muted">
              <th className="sr-only">Time</th>
              <th className="sr-only">Country</th>
              <th className="sr-only">Event</th>
              <th className="sr-only">Importance</th>
              {sections.economicCalendar.columns.map((c) => (
                <th key={c} className="w-24 pb-2 text-end font-normal">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          {loading ? (
            <tbody>
              {Array.from({ length: 8 }, (_, i) => (
                <tr key={i} className="border-b border-border-divider">
                  <td colSpan={7} className="py-4">
                    <Skeleton className="h-4 w-full" />
                  </td>
                </tr>
              ))}
            </tbody>
          ) : (
            days.map((day) => (
              <tbody key={day}>
                <tr>
                  <th colSpan={7} scope="rowgroup" className="pt-6 pb-2 text-start text-meta font-semibold text-fg-primary first:pt-0">
                    {day}
                  </th>
                </tr>
                {events
                  .filter((e) => e.day === day)
                  .map((e) => (
                    <tr key={e.id} className="border-b border-border-divider text-body">
                      <td className="w-16 py-3 pe-3 text-meta text-fg-secondary tnum">{e.time}</td>
                      <td className="w-9 py-3 pe-3">
                        <Flag country={e.country} size={20} title={e.country.toUpperCase()} />
                      </td>
                      <td className="py-3 pe-3">{e.event}</td>
                      <td className="w-14 py-3 pe-3">
                        <Importance level={e.importance} />
                      </td>
                      {[e.actual, e.forecast, e.prior].map((v, i) => (
                        <td key={i} className="w-24 py-3 text-end text-meta tnum">
                          {v ?? "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            ))
          )}
        </table>
      </div>
      <SeeAllLink href={sections.economicCalendar.href} className="mt-6">
        {sections.economicCalendar.seeAll}
      </SeeAllLink>
    </div>
  );
}

function Importance({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className="inline-flex gap-1" role="img" aria-label={`Importance ${level} of 3`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={cn("size-1.5 rounded-full", i <= level ? "bg-fg-primary" : "bg-border-hover")} />
      ))}
    </span>
  );
}
