"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"
import { MicIcon, SquareIcon } from "lucide-react"
import { toast } from "sonner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
}

/**
 * Dictation: the microphone's level drives a live waveform (and the orb), the browser's speech recognition (where
 * there is one) fills the transcript preview, and stopping hands the text to the composer.
 */
export function useVoice({ onText, onLevel }: { onText: (text: string) => void; onLevel?: (level: number) => void }) {
  const t = useTranslations("composer")
  const locale = useLocale()
  const [active, setActive] = React.useState(false)
  const [interim, setInterim] = React.useState("")
  const [levels, setLevels] = React.useState<number[]>(() => Array(28).fill(0))
  const stopRef = React.useRef<() => void>(() => {})
  const interimRef = React.useRef("")

  const stop = React.useCallback(() => stopRef.current(), [])

  const start = React.useCallback(async () => {
    const W = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }
    const Recognition = W.SpeechRecognition ?? W.webkitSpeechRecognition
    let stream: MediaStream | null = null
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      toast.error(t("micDenied"))
      return
    }
    const ctx = new AudioContext()
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    ctx.createMediaStreamSource(stream).connect(analyser)
    const data = new Uint8Array(analyser.frequencyBinCount)
    let raf = 0
    const draw = () => {
      analyser.getByteTimeDomainData(data)
      let sum = 0
      for (const v of data) sum += ((v - 128) / 128) ** 2
      const level = Math.min(1, Math.sqrt(sum / data.length) * 4)
      onLevel?.(level)
      setLevels((l) => [...l.slice(1), level])
      raf = requestAnimationFrame(draw)
    }
    draw()

    let finalText = ""
    let rec: SpeechRecognitionLike | null = null
    if (Recognition) {
      rec = new Recognition()
      rec.lang = locale
      rec.continuous = true
      rec.interimResults = true
      rec.onresult = (e) => {
        let live = ""
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i]
          if (r.isFinal) finalText += r[0].transcript
          else live += r[0].transcript
        }
        interimRef.current = finalText + live
        setInterim(interimRef.current)
      }
      rec.onerror = () => {}
      try {
        rec.start()
      } catch {}
    } else toast(t("voiceUnsupported"))

    stopRef.current = () => {
      cancelAnimationFrame(raf)
      rec?.stop()
      stream?.getTracks().forEach((tr) => tr.stop())
      void ctx.close()
      onLevel?.(0)
      setActive(false)
      setLevels(Array(28).fill(0))
      const said = (finalText || interimRef.current).trim()
      interimRef.current = ""
      setInterim("")
      if (said) onText(said)
      stopRef.current = () => {}
    }
    setActive(true)
  }, [locale, onLevel, onText, t])

  React.useEffect(() => () => stopRef.current(), [])
  return { active, interim, levels, start, stop }
}

export function VoiceButton({ active, onStart, onStop }: { active: boolean; onStart: () => void; onStop: () => void }) {
  const t = useTranslations("composer")
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-pressed={active}
          aria-label={active ? t("voiceStop") : t("voice")}
          onClick={active ? onStop : onStart}
          className={cn(
            "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-10 [&_svg]:size-[18px]",
            active && "bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive"
          )}
        >
          {active ? <SquareIcon className="fill-current" /> : <MicIcon />}
        </button>
      </TooltipTrigger>
      <TooltipContent>{active ? t("voiceStop") : t("voice")}</TooltipContent>
    </Tooltip>
  )
}

/** The waveform and live transcript shown while dictating. */
export function VoiceStrip({ levels, interim }: { levels: number[]; interim: string }) {
  const t = useTranslations("composer")
  return (
    <div className="flex items-center gap-3 px-4 pt-3" aria-live="polite">
      <span aria-hidden className="flex h-7 items-center gap-[3px]">
        {levels.map((l, i) => (
          <span key={i} className="w-[3px] rounded-full bg-aurora" style={{ height: `${Math.max(3, l * 28)}px`, opacity: 0.35 + l * 0.65 }} />
        ))}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{interim || t("listening")}</span>
    </div>
  )
}
