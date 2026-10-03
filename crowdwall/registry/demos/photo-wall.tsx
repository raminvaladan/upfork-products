import { PhotoMarquee } from "@/components/crowdwall-marquee";
import { crowdwallPhotos } from "@/components/crowdwall-data";

/* Demo only: the Geist font the design was made with. Once installed, the wall sits in your site's font. */
const FONT = `@import url("https://fonts.googleapis.com/css2?family=Geist:wght@300..600&display=block");`;

/* The photo wall on its own, under a line of social proof: two rows, set by hand, that pause on hover. */
export default function PhotoWallDemo() {
  return (
    <section className="w-full py-10 text-center" style={{ fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif" }}>
      <style>{FONT}</style>
      <p className="text-sm font-medium text-muted-foreground">Trusted by members in 180+ countries</p>
      <PhotoMarquee
        images={crowdwallPhotos}
        rows={2}
        rowDirections={["right", "left"]}
        durationSeconds={45}
        pauseOnHover
        className="mt-8"
      />
    </section>
  );
}
