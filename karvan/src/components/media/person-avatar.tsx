"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

/** A person's face, drawn from their `avatarSeed` by `/api/avatar/<seed>.svg`. While it loads, or if it can't, their initials. */
export const avatarSrc = (seed: string) => `/api/avatar/${encodeURIComponent(seed)}.svg`

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? "")
    .join("")

export function PersonAvatar({ seed, name, size = "default", className }: { seed: string; name: string; size?: "sm" | "default" | "lg"; className?: string }) {
  return (
    <Avatar size={size} className={cn(className)}>
      <AvatarImage src={avatarSrc(seed)} alt="" />
      <AvatarFallback>{initials(name)}</AvatarFallback>
    </Avatar>
  )
}
