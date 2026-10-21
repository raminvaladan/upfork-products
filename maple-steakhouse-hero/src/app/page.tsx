import { MapleDemo } from "@/components/demo/MapleDemo";
import { SteakhouseJsonLd } from "@/components/maple-hero/SteakhouseJsonLd";
import { heroSettings } from "@/components/maple-hero/hero-settings";

export default function Page() {
  return (
    <main>
      <SteakhouseJsonLd settings={heroSettings} />
      <MapleDemo initial="banquette" />
    </main>
  );
}
