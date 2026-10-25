"use client"

import { useRouter } from "next/navigation"
import { FastForward, Keyboard, Languages, LogOut, Pause, Play, RotateCcw, Settings2, ShoppingBag, UserRound, UserCog } from "lucide-react"
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"
import { useSettings } from "@/lib/settings"
import { SITE } from "@/lib/site"
import { useData, useClock, type Speed } from "@/lib/data/store"
import { ROLES, USERS } from "@/lib/data/seed/catalog"
import { useShell } from "@/lib/shell-store"
import { useUi } from "@/lib/ui-store"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import type { RoleId } from "@/lib/domain/types"

export function initials(name: string) {
  return name
    .replace(/^Dr\.\s*/, "")
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function UserAvatar({ name, hue, size = 32, className }: { name: string; hue: number; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold", className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: `oklch(var(--avatar-l, 0.92) 0.05 ${hue})`,
        color: `oklch(var(--avatar-fl, 0.38) 0.09 ${hue})`,
      }}
    >
      {initials(name)}
    </span>
  )
}

export function useCurrentUser() {
  const userId = useSettings((s) => s.userId)
  const role = useSettings((s) => s.role)
  const row = USERS.find((u) => u[0] === userId) ?? USERS[0]
  const hue = [...row[1]].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 360
  return { id: row[0], name: row[1], role, roleLabel: ROLES[role].label, title: row[3], hue }
}

export function UserMenuContent({ side = "bottom", align = "end" }: { side?: "top" | "bottom" | "right"; align?: "start" | "end" }) {
  const router = useRouter()
  const user = useCurrentUser()
  const signInAs = useSettings((s) => s.signInAs)
  const speed = useClock((s) => s.speed)
  const paused = useClock((s) => s.paused)
  const setSpeed = useClock((s) => s.setSpeed)
  const setPaused = useClock((s) => s.setPaused)
  const reset = useData((s) => s.reset)
  const setShortcuts = useShell((s) => s.setShortcuts)
  const setCustomizer = useShell((s) => s.setCustomizer)
  const dir = useUi((s) => s.dir)
  const setUi = useUi((s) => s.setUi)
  return (
    <DropdownMenuContent side={side} align={align} className="w-64">
      <DropdownMenuLabel className="flex items-center gap-2.5 py-2">
        <UserAvatar name={user.name} hue={user.hue} size={34} />
        <span className="min-w-0 leading-tight">
          <span className="block truncate font-semibold">{user.name}</span>
          <span className="block truncate text-[12px] font-normal text-muted-foreground">
            {user.title} · {user.roleLabel}
          </span>
        </span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => router.push("/settings/team")}>
        <UserRound /> Profile
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => setCustomizer(true)}>
        <Settings2 /> Preferences
      </DropdownMenuItem>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <UserCog /> Sign in as…
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-56">
          <DropdownMenuRadioGroup
            value={user.role}
            onValueChange={(v) => {
              const role = v as RoleId
              const u = USERS.find((x) => x[2] === role) ?? USERS[0]
              signInAs(u[0], role)
              toast.success(`Signed in as ${u[1]}`, { description: `${ROLES[role].label}: ${ROLES[role].description}` })
            }}
          >
            {(Object.keys(ROLES) as RoleId[]).map((r) => (
              <DropdownMenuRadioItem key={r} value={r}>
                {ROLES[r].label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuItem onSelect={() => setUi({ dir: dir === "rtl" ? "ltr" : "rtl" })}>
        <Languages /> {dir === "rtl" ? "Left-to-right layout" : "Right-to-left layout"}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => setShortcuts(true)}>
        <Keyboard /> Keyboard shortcuts <DropdownMenuShortcut>?</DropdownMenuShortcut>
      </DropdownMenuItem>
      {SITE.buyUrl && (
        <DropdownMenuItem asChild>
          <a href={SITE.buyUrl} target="_blank" rel="noopener">
            <ShoppingBag /> Get {SITE.name}
          </a>
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuLabel className="micro text-faint-foreground">Demo controls</DropdownMenuLabel>
      <DropdownMenuItem onSelect={(e) => (e.preventDefault(), setPaused(!paused))}>
        {paused ? <Play /> : <Pause />} {paused ? "Resume simulation" : "Pause simulation"} <DropdownMenuShortcut>.</DropdownMenuShortcut>
      </DropdownMenuItem>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <FastForward /> Speed · {speed}×
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <DropdownMenuRadioGroup value={String(speed)} onValueChange={(v) => setSpeed(Number(v) as Speed)}>
            {[1, 5, 20].map((s) => (
              <DropdownMenuRadioItem key={s} value={String(s)}>
                {s}× {s === 1 ? "(real time)" : ""}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuItem
        onSelect={() => {
          reset()
          toast.success("Demo data reset", { description: "Every change you made was cleared." })
        }}
      >
        <RotateCcw /> Reset demo data
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => router.push("/login")}>
        <LogOut /> Sign out
      </DropdownMenuItem>
    </DropdownMenuContent>
  )
}
