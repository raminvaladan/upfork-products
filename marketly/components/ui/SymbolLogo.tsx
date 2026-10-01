import Image from "next/image";
import type { Logo } from "@/data/types";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";
import { Flag, FlagPair } from "./Flag";
import { Icon } from "./Icon";

export type LogoSize = 20 | 24 | 28 | 36 | 44 | 56 | 72;

/**
 * A symbol's logo at a fixed size: an image, a colored disc with text or an icon, a flag or a currency pair. Without a
 * logo it falls back to the first letter of the name on a light disc, the way the reference site does.
 */
export function SymbolLogo({ logo, name, size = 36, className }: { logo?: Logo; name: string; size?: LogoSize; className?: string }) {
  const base = cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full select-none", className);
  const fontSize = size >= 56 ? Math.round(size * 0.36) : size >= 36 ? Math.round(size * 0.4) : Math.round(size * 0.46);

  if (!logo) {
    return (
      <span className={cn(base, "bg-chip text-fg-muted font-semibold")} style={{ width: size, height: size, fontSize }} aria-hidden>
        {initials(name)}
      </span>
    );
  }

  switch (logo.kind) {
    case "image":
      return (
        <span className={cn(base, "bg-chip")} style={{ width: size, height: size }}>
          <Image src={logo.src} alt="" width={size} height={size} className="size-full object-cover" />
        </span>
      );
    case "text": {
      const long = logo.text.length >= 3;
      return (
        <span
          className={cn(base, "font-bold tracking-tight")}
          style={{ width: size, height: size, background: logo.bg, color: logo.fg ?? "#fff", fontSize: long ? Math.round(fontSize * 0.86) : fontSize }}
          aria-hidden
        >
          {logo.text}
        </span>
      );
    }
    case "icon":
      return (
        <span className={base} style={{ width: size, height: size, background: logo.bg, color: logo.fg ?? "#fff" }} aria-hidden>
          <Icon name={logo.icon} size={Math.round(size * 0.5)} strokeWidth={2} />
        </span>
      );
    case "flag":
      return <Flag country={logo.country} size={size} className={className} />;
    case "flags":
      return <FlagPair countries={logo.countries} size={size} className={className} />;
  }
}
