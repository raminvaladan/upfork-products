"use client"

import { Images, Pause, Play } from "lucide-react"
import { useEffect, useState } from "react"

import { KarvanImage } from "@/components/media/karvan-image"

const BEAT_MS = 2800
const SIZES = "(min-width: 1536px) 18vw, (min-width: 640px) 34vw, 90vw"

/**
 * A "video review" with no video (DECISIONS P4a.6). The book has photographs and no files, so a play button that opens nothing would be a lie and stock footage a worse one. This plays what the traveler actually has: their photographs, one after
 * another, with a progress bar for each, and it says "Photo story" on the tag. A buyer with real clips swaps this for a `<video>`. The other photos load on the first press, and the poster is the only cost until then.
 */
export function StoryPlayer({ photos, labels }: { photos: string[]; labels: { play: string; pause: string; tag: string } }) {
  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % photos.length), BEAT_MS)
    return () => window.clearInterval(timer)
  }, [playing, photos.length])

  return (
    <div data-story-player="" data-playing={playing ? "" : undefined} className="story-player" style={{ "--story-beat": `${BEAT_MS}ms` } as React.CSSProperties}>
      <KarvanImage id={photos[0] as string} alt="" sizes={SIZES} ratio="fill" className="absolute! inset-0" />
      {started
        ? photos.slice(1).map((photo, frame) => (
            <span key={photo} className="story-frame" style={{ opacity: frame + 1 <= index ? 1 : 0 }}>
              <KarvanImage id={photo} alt="" sizes={SIZES} ratio="fill" className="absolute! inset-0" imgClassName="transition-none" />
            </span>
          ))
        : null}
      <span aria-hidden="true" className="scrim-bottom absolute inset-x-0 bottom-0 h-1/2" />
      <span className="absolute start-3 top-3 z-2 flex items-center gap-1.5 rounded-full bg-night/60 px-2.5 py-1 text-[0.6875rem] text-night-foreground">
        <Images aria-hidden="true" className="size-3" />
        {labels.tag}
      </span>
      <button
        type="button"
        aria-pressed={playing}
        aria-label={playing ? labels.pause : labels.play}
        onClick={() => {
          setStarted(true)
          setPlaying((value) => !value)
        }}
        className="glass absolute! inset-0 z-2 m-auto grid size-14 place-items-center rounded-full text-foreground transition-transform duration-150 hover:scale-105"
      >
        {playing ? <Pause aria-hidden="true" className="size-5" /> : <Play aria-hidden="true" className="size-5" />}
      </button>
      {started ? (
        <span aria-hidden="true" className="story-progress">
          {photos.map((photo, frame) => (
            <span key={photo} data-done={frame < index ? "" : undefined} data-now={frame === index ? "" : undefined}>
              <span key={frame === index ? `${index}` : "x"} />
            </span>
          ))}
        </span>
      ) : null}
    </div>
  )
}
