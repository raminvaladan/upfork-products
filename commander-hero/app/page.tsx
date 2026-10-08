import { CommanderHero } from "@/components/hero/CommanderHero";
import { heroConfig } from "@/components/hero/hero-config";
import { TrustTicker } from "@/components/hero/TrustTicker";
import { ThemeSwitch } from "@/components/demo/ThemeSwitch";
import { InspectionSection } from "@/components/site/InspectionSection";
import { NeedsBento } from "@/components/site/NeedsBento";
import { ReportSignup } from "@/components/site/ReportSignup";
import { siteConfig } from "@/components/site/site-content";
import { SiteShell } from "@/components/site/SiteShell";
import { StatsBand } from "@/components/site/StatsBand";

export default function Home() {
  const fresh = ["night-harness", "perch-set", "plant-trio"]
    .map((id) => heroConfig.products.find((p) => p.id === id))
    .filter((p) => p !== undefined);
  return (
    <SiteShell>
      <main>
        {/* The demo follows its theme switch; on a site of your own pick "dark", "light" or "auto". */}
        <CommanderHero theme="auto" />
        <div className="relative z-0 pt-12 lg:pt-[68px]">
          <TrustTicker items={heroConfig.trust} />
        </div>
        <InspectionSection copy={siteConfig.inspection} />
        <StatsBand stats={siteConfig.stats} />
        <NeedsBento copy={siteConfig.needs} fresh={fresh} />
        <ReportSignup copy={siteConfig.report} seal={siteConfig.inspection.seal} />
      </main>
      <ThemeSwitch />
    </SiteShell>
  );
}
