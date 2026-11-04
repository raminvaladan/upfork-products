import { Lightbulb } from "lucide-react"

import { TourCard } from "@/components/site/cards/tour-card"
import { DestinationGallery } from "@/components/site/destinations/destination-gallery"
import { DestinationMap } from "@/components/site/destinations/destination-map"
import type { ResolvedBlock } from "@/lib/site/editorial.server"
import { cn } from "@/lib/utils"

/**
 * Long-form text, for a journal story, a help article and, through its own blocks, a legal page: `.longform` in editorial.css holds the measure, leading and quote marks, and takes them from custom properties set per language, so a Persian page
 * isn't the English one with its direction flipped. A drop cap is only ever asked for on an English story, since connected script has no first letter to lift.
 */
export function LongForm({ blocks, dropCap, className }: { blocks: readonly ResolvedBlock[]; dropCap?: boolean; className?: string }) {
  return (
    <div className={cn("longform", className)} data-drop-cap={dropCap ? "" : undefined}>
      {blocks.map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </div>
  )
}

function Block({ block }: { block: ResolvedBlock }) {
  switch (block.type) {
    case "paragraph":
      return <p>{block.text}</p>
    case "heading":
      return <h2 id={block.id}>{block.text}</h2>
    case "list":
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )
    case "tip":
      return (
        <aside className="lf-tip">
          <Lightbulb aria-hidden="true" className="lf-tip-icon" />
          <p>{block.text}</p>
        </aside>
      )
    case "quote":
      return (
        <figure className="lf-quote">
          <blockquote>
            <p>{block.text}</p>
          </blockquote>
          {block.by ? <figcaption>{block.by}</figcaption> : null}
        </figure>
      )
    case "gallery":
      return (
        <figure className="lf-wide" data-lf-gallery="">
          <DestinationGallery photos={block.photos} name={block.caption} />
          <figcaption className="lf-caption">{block.caption}</figcaption>
        </figure>
      )
    case "map":
      return (
        <figure className="lf-wide" data-lf-map="">
          <DestinationMap stops={block.stops} name={block.name} ahead="0px" />
          <figcaption className="lf-caption">{block.caption}</figcaption>
        </figure>
      )
    case "tours":
      return block.tours.length > 0 ? (
        <section className="lf-wide" data-lf-tours="" aria-label={block.title}>
          <p className="lf-tours-title">{block.title}</p>
          <ul className="lf-tours" data-count={block.tours.length}>
            {block.tours.map((tour) => (
              <li key={tour.slug}>
                <TourCard tour={tour} sizes="(min-width: 1024px) 22rem, (min-width: 640px) 50vw, 100vw" />
              </li>
            ))}
          </ul>
        </section>
      ) : null
  }
}
