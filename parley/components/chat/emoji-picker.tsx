"use client"

import * as React from "react"
import { EmojiPicker as Frimousse, type SkinTone } from "frimousse"
import { SearchIcon } from "lucide-react"
import { cn } from "@/lib/utils"

/** The 20 quick emoji of the original composer, kept as the "Frequently used" row. */
export const QUICK_EMOJI = ["😀", "😂", "😊", "😍", "🥳", "👍", "👏", "🙏", "❤️", "🔥", "✅", "👋", "🎉", "💯", "🤔", "😅", "🙌", "💪", "✨", "🚀"]

/** The six reactions offered on hover. */
export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"]

/**
 * The emoji data the picker reads (Emojibase, English), served from public/ so nothing loads from a CDN. Both files
 * are named here so tools that host a project's public files (UpFork) find them; the picker wants their folder.
 */
const EMOJI_DATA = "/emojibase/en/data.json"
const EMOJI_MESSAGES = "/emojibase/en/messages.json"
const EMOJIBASE_URL = EMOJI_DATA.slice(0, EMOJI_DATA.lastIndexOf("/en/data.json"))
void EMOJI_MESSAGES

const RECENT_KEY = "parley.emoji.recent"
const TONE_KEY = "parley.emoji.tone"

function readRecent(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY)
    const list = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string").slice(0, 10) : []
  } catch {
    return []
  }
}

export function rememberEmoji(emoji: string) {
  try {
    const next = [emoji, ...readRecent().filter((e) => e !== emoji)].slice(0, 10)
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {}
}

function readTone(): SkinTone {
  try {
    const saved = typeof window === "undefined" ? null : (window.localStorage.getItem(TONE_KEY) as SkinTone | null)
    return saved && TONES.some((t) => t.tone === saved) ? saved : "none"
  } catch {
    return "none"
  }
}

const TONES: Array<{ tone: SkinTone; sample: string; label: string }> = [
  { tone: "none", sample: "👋", label: "Default skin tone" },
  { tone: "light", sample: "👋🏻", label: "Light skin tone" },
  { tone: "medium-light", sample: "👋🏼", label: "Medium-light skin tone" },
  { tone: "medium", sample: "👋🏽", label: "Medium skin tone" },
  { tone: "medium-dark", sample: "👋🏾", label: "Medium-dark skin tone" },
  { tone: "dark", sample: "👋🏿", label: "Dark skin tone" },
]

function EmojiRow({ title, emojis, onPick }: { title: string; emojis: string[]; onPick: (e: string) => void }) {
  if (!emojis.length) return null
  return (
    <div className="px-2 pt-1.5">
      <div className="px-1 pb-1 text-[11px] font-medium text-muted-foreground">{title}</div>
      <div className="grid grid-cols-10">
        {emojis.map((e, i) => (
          <button
            key={`${e}-${i}`}
            type="button"
            aria-label={e}
            onClick={() => onPick(e)}
            className="flex aspect-square items-center justify-center rounded-md text-xl transition-transform outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:scale-90 motion-reduce:transition-none"
          >
            {e}
          </button>
        ))}
      </div>
    </div>
  )
}

export function EmojiPicker({ onPick, className, autoFocus = true }: { onPick: (emoji: string) => void; className?: string; autoFocus?: boolean }) {
  // Recents and the skin tone live in this browser only (the picker only renders in the browser, in a popover).
  const [recent, setRecent] = React.useState<string[]>(() => (typeof window === "undefined" ? [] : readRecent()))
  const [tone, setTone] = React.useState<SkinTone>(readTone)
  const [search, setSearch] = React.useState("")
  const pick = (emoji: string) => {
    rememberEmoji(emoji)
    setRecent(readRecent())
    onPick(emoji)
  }
  return (
    <Frimousse.Root
      emojibaseUrl={EMOJIBASE_URL}
      skinTone={tone}
      columns={10}
      onEmojiSelect={({ emoji }) => pick(emoji)}
      className={cn("isolate flex h-[380px] w-[340px] max-w-full flex-col bg-popover", className)}
    >
      <div className="flex items-center gap-1.5 p-2 pb-1">
        <label className="relative flex-1">
          <span className="sr-only">Search emoji</span>
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Frimousse.Search
            autoFocus={autoFocus}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search emoji"
            className="h-8 w-full rounded-md border border-input bg-transparent pr-2 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
          />
        </label>
        <div role="radiogroup" aria-label="Skin tone" className="flex items-center rounded-md border border-input p-0.5">
          {TONES.map((t) => (
            <button
              key={t.tone}
              type="button"
              role="radio"
              aria-checked={tone === t.tone}
              aria-label={t.label}
              title={t.label}
              onClick={() => {
                setTone(t.tone)
                try {
                  window.localStorage.setItem(TONE_KEY, t.tone)
                } catch {}
              }}
              className={cn(
                "hidden size-6 items-center justify-center rounded text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex",
                tone === t.tone ? "flex bg-muted" : "opacity-60 hover:opacity-100"
              )}
            >
              {t.sample}
            </button>
          ))}
        </div>
      </div>
      {!search && (
        <>
          <EmojiRow title="Recent" emojis={recent} onPick={pick} />
          <EmojiRow title="Frequently used" emojis={QUICK_EMOJI} onPick={pick} />
        </>
      )}
      <Frimousse.Viewport className="relative mt-1 min-h-0 flex-1 outline-none">
        <Frimousse.Loading className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          Loading emoji…
        </Frimousse.Loading>
        <Frimousse.Empty className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          {({ search }) => <>No emoji for ‘{search}’</>}
        </Frimousse.Empty>
        <Frimousse.List
          className="pb-1.5 select-none"
          components={{
            CategoryHeader: ({ category, ...props }) => (
              <div {...props} className="bg-popover px-3 pt-2 pb-1 text-[11px] font-medium text-muted-foreground">
                {category.label}
              </div>
            ),
            Row: ({ children, ...props }) => (
              <div {...props} className="scroll-my-1.5 px-2">
                {children}
              </div>
            ),
            Emoji: ({ emoji, ...props }) => (
              <button
                {...props}
                className={cn(
                  "flex aspect-square w-[calc(100%/10)] items-center justify-center rounded-md text-xl",
                  emoji.isActive && "bg-muted"
                )}
              >
                {emoji.emoji}
              </button>
            ),
          }}
        />
      </Frimousse.Viewport>
      <div className="flex h-9 items-center gap-2 border-t px-3 text-xs text-muted-foreground">
        <Frimousse.ActiveEmoji>
          {({ emoji }) =>
            emoji ? (
              <>
                <span className="text-lg">{emoji.emoji}</span>
                <span className="truncate">{emoji.label}</span>
              </>
            ) : (
              <span>Pick an emoji…</span>
            )
          }
        </Frimousse.ActiveEmoji>
      </div>
    </Frimousse.Root>
  )
}
