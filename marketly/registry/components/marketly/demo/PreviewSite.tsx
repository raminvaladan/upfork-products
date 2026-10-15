"use client";

import { Suspense, use, useEffect, useState, type ReactNode } from "react";
import { MarketlyShell } from "@/components/marketly/layout/MarketlyShell";
import { SignInPage } from "@/components/marketly/routes/signin";
import { BrokersPage } from "@/components/marketly/routes/brokers";
import { FeaturesPage } from "@/components/marketly/routes/features";
import { IdeasPage } from "@/components/marketly/routes/ideas";
import { MarketsPage } from "@/components/marketly/routes/markets";
import { NewsPage } from "@/components/marketly/routes/news";
import { NotFound } from "@/components/marketly/routes/not-found";
import { Home } from "@/components/marketly/routes/home";
import { PricingPage } from "@/components/marketly/routes/pricing";
import { getSearchData } from "@/lib/marketly/api";

/*
 * The whole template in UpFork's live preview, which isn't a Next.js app: the pages are the routes' own components,
 * rendered once each as the server would render them (they await the data layer), and the template's links open them
 * here instead of leaving the preview. Only the demos use it.
 */
const ROUTES: Record<string, () => ReactNode | Promise<ReactNode>> = {
  "/signin": SignInPage,
  "/brokers": BrokersPage,
  "/features": FeaturesPage,
  "/ideas": IdeasPage,
  "/markets": MarketsPage,
  "/news": NewsPage,
  "/": Home,
  "/pricing": PricingPage,
};

const search = getSearchData();
const pages = new Map<string, Promise<ReactNode>>();
function page(path: string) {
  let found = pages.get(path);
  if (!found) {
    found = Promise.resolve((ROUTES[path] ?? NotFound)());
    pages.set(path, found);
  }
  return found;
}

function Page({ path }: { path: string }) {
  return <>{use(page(path))}</>;
}

export function PreviewSite({ start = "/" }: { start?: string }) {
  const [path, setPath] = useState(start);
  const searchData = use(search);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      const href = link?.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      event.preventDefault();
      const [route, hash] = href.split("#");
      const next = route.split("?")[0] || path;
      if (next !== path) {
        setPath(next);
        window.scrollTo(0, 0);
      }
      // the header reads where the page's sheet is on scroll: a new page moves it without one
      requestAnimationFrame(() => {
        if (hash) document.getElementById(hash)?.scrollIntoView();
        window.dispatchEvent(new Event("scroll"));
      });
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [path]);

  return (
    <MarketlyShell searchData={searchData}>
      <Suspense key={path} fallback={<div className="min-h-svh bg-hero" />}>
        <Page path={path} />
      </Suspense>
    </MarketlyShell>
  );
}
