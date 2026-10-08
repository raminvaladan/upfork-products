import type { ReactNode } from "react";
import { CartProvider } from "../cart/CartProvider";
import { heroConfig } from "../hero/hero-config";
import { SiteNav } from "../nav/SiteNav";
import { siteConfig } from "./site-content";
import { SiteFooter } from "./SiteFooter";
import "./site.css";

/** The demo's page frame: the cart, the nav, and whatever page sits inside. */
export function SiteShell({ children }: { children: ReactNode }) {
  const { brand, nav, copy } = heroConfig;
  return (
    <CartProvider toastMessage={copy.toastAdded}>
      <SiteNav
        brand={brand}
        links={nav.links}
        accountHref={nav.accountHref}
        labels={{ search: nav.searchLabel, account: nav.accountLabel, menu: nav.menuLabel, cart: copy.cartLabel }}
      />
      {children}
      <SiteFooter copy={siteConfig.footer} brand={brand.name} />
    </CartProvider>
  );
}
