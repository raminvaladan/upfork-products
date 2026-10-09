"use client";

import { useState } from "react";
import PerspectiveCards from "@/components/perspective-cards";
import { demoItems } from "./items";
import { DEFAULTS, TunePanel } from "./TunePanel";

/** The first section: the component as shipped, following the page's theme, with the Tune panel bound to it. */
export function DemoHero() {
  const [tuning, setTuning] = useState(DEFAULTS);
  return (
    <>
      <PerspectiveCards
        items={demoItems}
        headingAs="h1"
        eyebrow="The library · 120+ resources"
        headline={
          <>
            Everything you need,
            <br />
            <span className="text-[color:var(--pc-muted)]">in one place.</span>
          </>
        }
        subheadline="A growing library of tools, guides and resources to help you build better, move faster and create with confidence."
        cta={{ label: "Browse the library", href: "#tuning", secondary: { label: "How it works", href: "#install" } }}
        theme="auto"
        {...tuning}
      />
      <TunePanel value={tuning} onChange={setTuning} />
    </>
  );
}

/** The second section: the same component on a fixed dark theme with a warm accent and the scatter layout. */
export function DemoDark() {
  return (
    <PerspectiveCards
      items={demoItems}
      eyebrow={'theme="dark" · layout="scatter"'}
      headline={
        <>
          Every detail,
          <br />
          <span className="text-[color:var(--pc-muted)]">even in the dark.</span>
        </>
      }
      subheadline="The same ten cards with a warm accent and a looser composition. Hover one, then open it."
      cta={{ label: "Get the component", href: "#install", secondary: { label: "Tuning guide", href: "#tuning" } }}
      theme="dark"
      accent="#ff7a3d"
      layout="scatter"
      seed={11}
    />
  );
}
