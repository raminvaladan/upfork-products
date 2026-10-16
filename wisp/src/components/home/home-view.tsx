"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { AccessibilityIcon, ArrowRightIcon, LayoutTemplateIcon, MessageCircleDashedIcon, PaletteIcon, XIcon } from "lucide-react"
import { Composer, type ComposerSubmit } from "@/components/composer/composer"
import { KIND_ICON } from "@/components/shell/chat-row"
import { HeaderButton } from "@/components/shell/header-button"
import { PageFrame, TemporaryBadge } from "@/components/shell/page-frame"
import { PROJECT_TINT, useNow } from "@/components/shell/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { DEFAULT_MODEL } from "@/config/models"
import { chatUrl } from "@/lib/chat/commands"
import { relativeTime } from "@/lib/chat/groups"
import { startChat } from "@/lib/chat/runner"
import { useWorkspace, ws } from "@/lib/chat/store"
import { ui } from "@/lib/ui"
import { cn } from "@/lib/utils"
import { AuroraOrb, type OrbState } from "./aurora-orb"

const IDEAS = [
  { n: 1, icon: LayoutTemplateIcon },
  { n: 2, icon: PaletteIcon },
  { n: 3, icon: AccessibilityIcon },
] as const

const noop = () => () => {}
const partOfDay = () => {
  const h = new Date().getHours()
  return h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"
}
/** The visitor's own clock decides (null on the server, so nothing wrong is rendered first). */
function useGreeting() {
  return React.useSyncExternalStore(noop, partOfDay, () => null) as "morning" | "afternoon" | "evening" | null
}

export function TemporaryToggle() {
  const t = useTranslations("shell")
  const temporary = useWorkspace((s) => s.temporary)
  return (
    <HeaderButton label={temporary ? t("temporaryOn") : t("temporaryChat")} aria-pressed={temporary} active={temporary} onClick={() => ws.set({ temporary: !temporary })}>
      <MessageCircleDashedIcon />
    </HeaderButton>
  )
}

function ContinueRow() {
  const t = useTranslations("home")
  const locale = useLocale()
  const now = useNow()
  const chats = useWorkspace((s) => s.chats)
  const hydrated = useWorkspace((s) => s.hydrated)
  const recent = React.useMemo(() => Object.values(chats).filter((c) => !c.archived && !c.id.startsWith("t_")).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3), [chats])
  if (!hydrated)
    return (
      <div className="grid gap-2 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    )
  if (!recent.length) return null
  return (
    <section aria-labelledby="continue-title" className="grid gap-2">
      <h2 id="continue-title" className="text-sm font-medium text-muted-foreground">
        {t("continue")}
      </h2>
      <ul className="grid gap-2 sm:grid-cols-3">
        {recent.map((c) => {
          const Icon = KIND_ICON[c.kind]
          return (
            <li key={c.id}>
              <Link href={chatUrl(c.id)} className="flex h-full items-center gap-3 rounded-xl border bg-card/70 p-3 outline-none transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{c.title}</span>
                  <span className="block text-xs text-muted-foreground">{relativeTime(c.updatedAt, now, locale)}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function HomeView() {
  const t = useTranslations("home")
  const router = useRouter()
  const search = useSearchParams()
  const temporary = useWorkspace((s) => s.temporary)
  const name = useWorkspace((s) => s.settings.profile.name.split(" ")[0])
  const projectId = search.get("project")
  const project = useWorkspace((s) => (projectId ? s.projects[projectId] : undefined))
  const greeting = useGreeting()
  const [typing, setTyping] = React.useState(false)
  const [level, setLevel] = React.useState(0)
  const orb: OrbState = level > 0.02 ? "voice" : typing ? "typing" : "idle"

  const go = (o: ComposerSubmit) => {
    const id = startChat({ ...o, projectId: project?.id ?? null, temporary })
    router.push(chatUrl(id))
  }

  return (
    <PageFrame
      start={
        project ? (
          <span className="inline-flex h-8 items-center gap-2 rounded-full border bg-card ps-1.5 pe-1 text-sm">
            <span aria-hidden className={cn("flex size-5 items-center justify-center rounded-full text-[11px]", PROJECT_TINT[project.color])}>
              {project.emoji}
            </span>
            {t("inProject", { name: project.name })}
            <Link href="/" aria-label={t("leaveProject")} className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              <XIcon className="size-3.5" />
            </Link>
          </span>
        ) : (
          <TemporaryBadge />
        )
      }
      end={<TemporaryToggle />}
      className="relative"
    >
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-aurora-soft opacity-70 dark:opacity-100" />
      <div aria-hidden className="grain pointer-events-none absolute inset-0" />
      <div className="relative mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 pb-10 in-data-[layout=compact]:max-w-2xl sm:px-6">
        <div className="flex flex-1 flex-col items-center justify-center pt-[min(9vh,5rem)] pb-8 text-center">
          <AuroraOrb state={orb} level={level} mono={temporary} size={104} className="mb-7" />
          {temporary ? (
            <>
              <h1 className="font-display text-[40px] leading-tight tracking-tight sm:text-[48px]">{t("tempTitle")}</h1>
              <p className="mt-2 max-w-md text-[15px] text-muted-foreground">{t("tempBody")}</p>
              <button
                type="button"
                onClick={() => ws.set({ temporary: false })}
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-full border border-dashed border-ring px-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              >
                <XIcon className="size-4" />
                {t("tempExit")}
              </button>
            </>
          ) : (
            <div className={cn("transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none", greeting ? "opacity-100" : "translate-y-1.5 opacity-0")}>
              <h1 className="font-display text-[40px] leading-[1.1] tracking-tight text-balance sm:text-[56px]">
                <GreetingLine part={greeting ?? "evening"} name={name} />
              </h1>
              <p className="mt-3 text-[15px] text-muted-foreground sm:text-base">{t("subline")}</p>
            </div>
          )}
        </div>

        <Composer variant="hero" onSubmit={go} onTyping={setTyping} onVoiceLevel={setLevel} autoFocus />

        {!temporary && (
          <div className="mt-10 grid gap-8">
            <section aria-labelledby="ideas-title" className="grid gap-3">
              <div className="flex items-center justify-between">
                <h2 id="ideas-title" className="text-sm font-medium text-muted-foreground">
                  {t("ideasTitle")}
                </h2>
                <button type="button" onClick={() => ui.open({ type: "library" })} className="rounded-sm text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                  {t("showAll")}
                </button>
              </div>
              <ul className="grid gap-3 sm:grid-cols-3">
                {IDEAS.map(({ n, icon: Icon }) => (
                  <li key={n}>
                    <button
                      type="button"
                      onClick={() => go({ text: t(`idea${n}Prompt`), attachments: [], mode: null, style: "default", model: DEFAULT_MODEL })}
                      className="group/idea flex h-full w-full flex-col items-start gap-3 rounded-xl border bg-card p-4 text-start shadow-surface outline-none transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-0.5 hover:bg-accent/30 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring motion-reduce:hover:translate-y-0"
                    >
                      <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                        <Icon className="size-[18px]" />
                      </span>
                      <span className="grid gap-1">
                        <span className="text-sm font-semibold">{t(`idea${n}Title`)}</span>
                        <span className="text-[13px] leading-snug text-muted-foreground">{t(`idea${n}Body`)}</span>
                      </span>
                      <span className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-primary">
                        {t("usePrompt")}
                        <ArrowRightIcon className="size-3.5 transition-transform group-hover/idea:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover/idea:-translate-x-0.5" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
            <ContinueRow />
          </div>
        )}
      </div>
    </PageFrame>
  )
}

function GreetingLine({ part, name }: { part: "morning" | "afternoon" | "evening"; name: string }) {
  const t = useTranslations("home")
  // The sentence comes from the translation; the name in it is set in italics and filled with the aurora.
  const marker = "\u0000"
  const [before, after] = t(part, { name: marker }).split(marker)
  return (
    <>
      {before}
      <em className="text-aurora pe-1 italic">{name}</em>
      {after}
    </>
  )
}
