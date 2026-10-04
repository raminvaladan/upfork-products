import { AfterHero } from "@/components/demo/after-hero";
import { ThemeSwitch } from "@/components/demo/theme-switch";
import { InfallHero } from "@/components/sections/infall-hero/infall-hero";
import { infallHero } from "@/components/sections/infall-hero/data";

export default function Home() {
  return (
    <main>
      <InfallHero {...infallHero} theme="auto" />
      <AfterHero />
      <ThemeSwitch />
    </main>
  );
}
