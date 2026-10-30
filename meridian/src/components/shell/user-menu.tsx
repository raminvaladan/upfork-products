"use client"

import { Building2, ChartColumn, CreditCard, Keyboard, LogOut, Monitor, Moon, Palette, Settings, Sun } from "lucide-react"
import Link from "@/components/kit/intent-link"
import { toast } from "sonner"

import { useShell } from "@/components/shell/shell-provider"
import { useThemeCustomizer } from "@/components/theme/theme-customizer-provider"
import {
  DropdownMenuContent,
  DropdownMenuGroup,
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
import { useWorkspaceHref } from "@/hooks/use-workspace"
import { modes, type Mode } from "@/lib/appearance"
import { useCurrentUser } from "@/lib/settings-store"
import { cn } from "@/lib/utils"

/** The member's monogram: a rounded square like every logo (§7.5), neutral, never a random colour. */
export function UserAvatar({ size = "sm", className }: { size?: "xs" | "sm"; className?: string }) {
  const user = useCurrentUser()
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden bg-muted font-semibold text-muted-foreground ring-1 ring-border/60 select-none ring-inset",
        size === "xs" ? "size-7 rounded-lg text-overline" : "size-8 rounded-[10px] text-caption",
        className,
      )}
    >
      {user.photo ? (
        // a local data URL saved by Settings → Profile; next/image adds nothing here
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.photo} alt="" className="size-full object-cover" />
      ) : (
        user.initials
      )}
    </span>
  )
}

const modeIcon = { light: Sun, dark: Moon, system: Monitor } satisfies Record<Mode, unknown>
const modeLabel: Record<Mode, string> = { light: "Light", dark: "Dark", system: "System" }

/**
 * The avatar menu (§10.8), shared by the header avatar and the sidebar's user card: who is signed in, shortcuts to
 * their own pages, keyboard shortcuts, theme, sign out.
 */
export function UserMenuContent(props: React.ComponentProps<typeof DropdownMenuContent>) {
  const user = useCurrentUser()
  const { open } = useShell()
  const { appearance, setMode } = useThemeCustomizer()
  const href = useWorkspaceHref()

  return (
    <DropdownMenuContent className="w-64" {...props}>
      <DropdownMenuLabel className="flex items-center gap-3 p-2 font-normal">
        <UserAvatar />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-body-strong text-foreground">{user.name}</span>
          <span className="truncate text-caption font-normal text-muted-foreground">{user.email}</span>
          <span className="mt-1 inline-flex h-5 w-fit items-center rounded-full bg-muted px-2 text-caption text-muted-foreground">
            {user.role}
          </span>
        </span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem asChild>
          <Link href={href("/accounts")}>
            <Building2 strokeWidth={1.75} />
            My accounts
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={href("/cards")}>
            <CreditCard strokeWidth={1.75} />
            My cards
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={href("/money-management/monthly-analytics")}>
            <ChartColumn strokeWidth={1.75} />
            Monthly analytics
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={href("/settings")}>
            <Settings strokeWidth={1.75} />
            Settings
          </Link>
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem onSelect={() => open("shortcuts")}>
          <Keyboard strokeWidth={1.75} />
          Keyboard shortcuts
          <DropdownMenuShortcut>?</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="gap-2 [&_svg:not([class*='text-'])]:text-muted-foreground">
            <Sun strokeWidth={1.75} className="size-4" />
            Switch theme
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-40">
            <DropdownMenuRadioGroup value={appearance.mode} onValueChange={(value) => setMode(value as Mode)}>
              {modes.map((mode) => {
                const Icon = modeIcon[mode]
                return (
                  <DropdownMenuRadioItem key={mode} value={mode}>
                    <Icon strokeWidth={1.75} />
                    {modeLabel[mode]}
                  </DropdownMenuRadioItem>
                )
              })}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onSelect={() => open("customizer")}>
          <Palette strokeWidth={1.75} />
          Appearance…
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        className="text-negative-text focus:bg-negative-soft focus:text-negative-text [&_svg:not([class*='text-'])]:text-negative-text"
        onSelect={() =>
          toast("You're in the demo workspace", { description: "Connect your sign-in provider to enable sign-out." })
        }
      >
        <LogOut strokeWidth={1.75} />
        Sign out
      </DropdownMenuItem>
    </DropdownMenuContent>
  )
}
