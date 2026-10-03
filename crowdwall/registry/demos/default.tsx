import { CommunityHero } from "@/components/crowdwall-hero";
import { communityHero } from "@/components/crowdwall-data";

/* Demo only: the Geist font the design was made with. Once installed, the hero uses your site's font. */
const FONT = `@import url("https://fonts.googleapis.com/css2?family=Geist:wght@300..600&display=block");`;

export default function CrowdwallDemo() {
  return (
    <div className="w-full" style={{ fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif" }}>
      <style>{FONT}</style>
      <CommunityHero {...communityHero} className="py-12 md:py-16" />
    </div>
  );
}
