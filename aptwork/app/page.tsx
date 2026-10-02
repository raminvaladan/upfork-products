import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ContactModalProvider } from "@/components/providers/ContactModalProvider";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { Hero } from "@/components/hero/Hero";
import { Workflows } from "@/components/sections/Workflows";
import { Principles } from "@/components/sections/Principles";
import { Blocks } from "@/components/sections/Blocks";
import { AiGrid } from "@/components/sections/AiGrid";
import { FeatureStack } from "@/components/sections/FeatureStack";
import { Integrations } from "@/components/sections/Integrations";
import { Results } from "@/components/sections/Results";
import { Enterprise } from "@/components/sections/Enterprise";
import { Testimonials } from "@/components/sections/Testimonials";
import { Pricing } from "@/components/sections/Pricing";
import { Faq } from "@/components/sections/Faq";

export default function Home() {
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
