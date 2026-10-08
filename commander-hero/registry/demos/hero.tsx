// @upfork layout=full-page background=plain
import { Fraunces, Manrope } from "next/font/google";

// The fonts the hero is drawn in. In your own app, load them once in app/layout.tsx with the same variables.
const fraunces = Fraunces({ subsets: ["latin"], display: "swap", axes: ["SOFT", "WONK", "opsz"], variable: "--font-fraunces" });
const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-manrope" });
const fonts = `${fraunces.variable} ${manrope.variable}`;

import { CartProvider } from "../components/cart/CartProvider";
import { CommanderHero } from "../components/hero/CommanderHero";
import { heroConfig } from "../components/hero/hero-config";
import { TrustTicker } from "../components/hero/TrustTicker";
import { SiteNav } from "../components/nav/SiteNav";

export default function CommanderHeroDemo() {
  const { brand, nav, copy } = heroConfig;
  return (
    <div className={`${fonts} min-h-svh bg-page font-body text-ink antialiased`}>
      <CartProvider toastMessage={copy.toastAdded}>
        <SiteNav
          brand={brand}
          links={nav.links}
          accountHref={nav.accountHref}
          labels={{ search: nav.searchLabel, account: nav.accountLabel, menu: nav.menuLabel, cart: copy.cartLabel }}
        />
        <CommanderHero theme="auto" />
        <div className="relative z-0 pb-10 pt-12 lg:pt-[68px]">
          <TrustTicker items={heroConfig.trust} />
        </div>
      </CartProvider>
    </div>
  );
}
