"use client";

import Link from "next/link";
import { User } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/marketly/ui/popover";
import { Switch } from "@/components/marketly/ui/switch";
import { header } from "@/lib/marketly/data/copy";
import { cn } from "@/lib/utils";
import { useTheme } from "./ThemeProvider";

const rowClass = "flex h-10 w-full items-center gap-2.5 rounded-chip px-3 text-meta text-fg-primary no-underline transition-colors duration-150 hover:bg-chip";

/** The round user button: sign in, help, what's new and the dark-theme switch. */
export function UserMenu({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  return (
    <Popover>
      <PopoverTrigger
        aria-label={header.account}
        className={cn("hdr-focus inline-flex size-10 items-center justify-center rounded-full text-(--hdr-fg) transition-colors duration-150 hover:bg-(--hdr-hover) aria-expanded:bg-(--hdr-hover)", className)}
      >
        <User aria-hidden className="size-6" strokeWidth={1.5} />
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[232px] gap-0 rounded-menu p-2 text-fg-primary shadow-dropdown ring-0">
        <Link href="/signin" className={cn(rowClass, "font-medium text-link hover:text-link")}>
          <User aria-hidden className="size-5" strokeWidth={1.75} />
          {header.signIn}
        </Link>
        <Divider />
        <Link href="/features" className={rowClass}>{header.helpCenter}</Link>
        <Link href="/news" className={rowClass}>{header.whatsNew}</Link>
        <Divider />
        <label className={cn(rowClass, "cursor-pointer justify-between")}>
          <span>{header.darkTheme}</span>
          <Switch checked={theme === "dark"} onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")} aria-label={header.darkTheme} />
        </label>
      </PopoverContent>
    </Popover>
  );
}

function Divider() {
  return <div role="separator" className="my-2 h-px bg-border-divider" />;
}
