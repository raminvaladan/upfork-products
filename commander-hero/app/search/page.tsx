import type { Metadata } from "next";
import Link from "next/link";
import { heroConfig } from "@/components/hero/hero-config";
import { icons } from "@/components/hero/icons";
import { formatPrice, searchCatalog } from "@/components/hero/search";
import { SiteShell } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "Search — Commander & Co." };

/** A stub results page for the hero's search: replace with your shop's real search. */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q: raw } = await searchParams;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 120);
  const results = searchCatalog(q, heroConfig.products, heroConfig.categories);
  return (
    <SiteShell>
      <main className="mx-auto max-w-[960px] px-[clamp(20px,3.4vw,48px)] pb-24 pt-32">
        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-ink-muted">Search (stub page)</p>
        <h1 className="mt-3 font-display text-[clamp(30px,4vw,46px)] font-semibold tracking-[-0.02em]">
          {q ? <>Results for “{q}”</> : "Search the shop"}
        </h1>
        {results.length ? (
          <ul className="mt-10 divide-y divide-glass-border border-y border-glass-border">
            {results.map((item) => {
              if (item.kind === "category") {
                const Icon = icons[item.category.icon];
                return (
                  <li key={item.id}>
                    <a href={item.href} className="flex min-h-16 items-center gap-4 py-3 hover:text-accent-text">
                      <Icon size={22} aria-hidden="true" />
                      <span className="font-semibold">{item.category.label}</span>
                      <span className="text-ink-muted">Category</span>
                    </a>
                  </li>
                );
              }
              const p = item.product;
              const Icon = icons[p.icon];
              return (
                <li key={item.id}>
                  <a href={p.href} className="flex min-h-16 items-center gap-4 py-3 hover:text-accent-text">
                    <span className="grid size-11 place-items-center rounded-[10px] text-[#fff6ea]" style={{ background: `radial-gradient(120% 110% at 28% 18%, ${p.tone[0]}, ${p.tone[1]} 80%)` }}>
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{p.name}</span>
                      <span className="block text-[14px] text-ink-muted">{p.spec}</span>
                    </span>
                    <span className="font-bold tabular-nums">{formatPrice(p.price, p.currency)}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-8 text-ink-muted">{q ? heroConfig.copy.noResults.replace("{q}", q) : "Type what your pet needs in the hero's search."}</p>
        )}
        <Link href="/" className="mt-10 inline-block font-semibold text-accent-text underline underline-offset-4">
          Back to the Commander
        </Link>
      </main>
    </SiteShell>
  );
}
