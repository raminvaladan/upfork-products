import { Header } from "@/components/aptwork/layout/Header";
import { Footer } from "@/components/aptwork/layout/Footer";
import { ContactModalProvider } from "@/components/aptwork/providers/ContactModalProvider";
import { SmoothScroll } from "@/components/aptwork/providers/SmoothScroll";
import { Hero } from "@/components/aptwork/hero/Hero";
import { Workflows } from "@/components/aptwork/sections/Workflows";
import { Principles } from "@/components/aptwork/sections/Principles";
import { Blocks } from "@/components/aptwork/sections/Blocks";
import { AiGrid } from "@/components/aptwork/sections/AiGrid";
import { FeatureStack } from "@/components/aptwork/sections/FeatureStack";
import { Integrations } from "@/components/aptwork/sections/Integrations";
import { Results } from "@/components/aptwork/sections/Results";
import { Enterprise } from "@/components/aptwork/sections/Enterprise";
import { Testimonials } from "@/components/aptwork/sections/Testimonials";
import { Pricing } from "@/components/aptwork/sections/Pricing";
import { Faq } from "@/components/aptwork/sections/Faq";
import { AptworkShell } from "@/components/aptwork/layout/AptworkShell";

function HomeContent() {
  return (
    <SmoothScroll>
      <ContactModalProvider>
        <Header />
        <main>
          <Hero />
          <Workflows />
          <Principles />
          <Blocks />
          <AiGrid />
          <FeatureStack />
          <Integrations />
          <Results />
          <Enterprise />
          <Testimonials />
          <Pricing />
          <Faq />
        </main>
        <Footer />
      </ContactModalProvider>
    </SmoothScroll>
  );
}

/** The landing page inside Aptwork's shell: its fonts, the dark background and the text colour. */
export default function Home() {
  return (
    <AptworkShell>
      <HomeContent />
    </AptworkShell>
  );
}
