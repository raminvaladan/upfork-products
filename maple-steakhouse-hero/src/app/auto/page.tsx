import { MapleHero } from "@/components/maple-hero/MapleHero";

/** palette="auto": the dark Red Banquette with a dark system setting (or a .dark class on <html>), else Butcher Paper. */
export default function AutoPage() {
  return (
    <main>
      <MapleHero palette="auto" />
    </main>
  );
}
