import type { Metadata } from "next";
import { afterCopy } from "@/components/demo/after-copy";
import { AfterHero } from "@/components/demo/after-hero";
import { ThemeSwitch } from "@/components/demo/theme-switch";
import { InfallHero } from "@/components/sections/infall-hero/infall-hero";
import { studioHero } from "@/components/sections/infall-hero/data";

export const metadata: Metadata = { title: "Lensmark: we bend attention" };

/** The same hero as a design studio's front page. */
export default function Studio() {
  return (
    <main>
      <InfallHero {...studioHero} theme="auto" />
      <AfterHero copy={afterCopy.studio} />
      <ThemeSwitch />
    </main>
  );
}
