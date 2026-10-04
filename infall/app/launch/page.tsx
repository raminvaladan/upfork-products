import type { Metadata } from "next";
import { afterCopy } from "@/components/demo/after-copy";
import { AfterHero } from "@/components/demo/after-hero";
import { ThemeSwitch } from "@/components/demo/theme-switch";
import { InfallHero } from "@/components/sections/infall-hero/infall-hero";
import { launchHero } from "@/components/sections/infall-hero/data";

export const metadata: Metadata = { title: "Darkwell: something massive is coming" };

/** The same hero as a launch page with a waiting list. */
export default function Launch() {
  return (
    <main>
      <InfallHero {...launchHero} theme="auto" />
      <AfterHero copy={afterCopy.launch} />
      <ThemeSwitch />
    </main>
  );
}
