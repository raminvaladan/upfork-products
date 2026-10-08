// @upfork layout=full-page background=plain
import { Fraunces, Manrope } from "next/font/google";

// The fonts the hero is drawn in. In your own app, load them once in app/layout.tsx with the same variables.
const fraunces = Fraunces({ subsets: ["latin"], display: "swap", axes: ["SOFT", "WONK", "opsz"], variable: "--font-fraunces" });
const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-manrope" });
const fonts = `${fraunces.variable} ${manrope.variable}`;

import { CommanderHero } from "../components/hero/CommanderHero";
import { heroConfig } from "../components/hero/hero-config";
import { TrustTicker } from "../components/hero/TrustTicker";
import { InspectionSection } from "../components/site/InspectionSection";
import { NeedsBento } from "../components/site/NeedsBento";
import { ReportSignup } from "../components/site/ReportSignup";
import { siteConfig } from "../components/site/site-content";
import { SiteShell } from "../components/site/SiteShell";
import { StatsBand } from "../components/site/StatsBand";

export default function CommanderPageDemo() {
  const fresh = heroConfig.products.filter((p) => ["night-harness", "perch-set", "plant-trio"].includes(p.id));
  return (
    <div className={`${fonts} min-h-svh bg-page font-body text-ink antialiased`}>
      <SiteShell>
        <main>
          {/* "auto" follows the page's light or dark theme. */}
          <CommanderHero theme="auto" />
          <div className="relative z-0 pt-12 lg:pt-[68px]">
            <TrustTicker items={heroConfig.trust} />
          </div>
          <InspectionSection copy={siteConfig.inspection} />
          <StatsBand stats={siteConfig.stats} />
          <NeedsBento copy={siteConfig.needs} fresh={fresh} />
          <ReportSignup copy={siteConfig.report} seal={siteConfig.inspection.seal} />
        </main>
      </SiteShell>
    </div>
  );
}
