"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

/** A chip row over the server's `<details>`: it sets `hidden` on a group, and the words stay HTML. It opens on one topic, since 48 questions would be four screens, and the server marks the rest `hidden`. They stay in the document, so what the page's FAQPage data lists is what the page holds, and with no script every topic shows. */
export function FaqTopics({ first, topics, labels, children }: { first: string | null; topics: readonly { id: string; label: string }[]; labels: { all: string; group: string }; children: ReactNode }) {
  const [topic, setTopic] = useState<string | null>(first)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    for (const group of box.current?.querySelectorAll<HTMLElement>("[data-faq-group]") ?? []) group.hidden = topic !== null && group.dataset.faqGroup !== topic
  }, [topic])
  return (
    <div ref={box}>
      <div role="group" aria-label={labels.group} className="mt-4 flex flex-wrap gap-2" data-faq-chips="">
        <button type="button" aria-pressed={topic === null} className="filter-chip" onClick={() => setTopic(null)}>
          {labels.all}
        </button>
        {topics.map((item) => (
          <button key={item.id} type="button" aria-pressed={topic === item.id} data-topic={item.id} className="filter-chip" onClick={() => setTopic(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      {children}
    </div>
  )
}
