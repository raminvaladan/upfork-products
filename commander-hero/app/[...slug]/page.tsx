import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";

export const metadata: Metadata = { title: "Placeholder — Commander & Co.", robots: { index: false } };

/** Demo only: the hero's links (shop, subscriptions, products) land here instead of on a 404. */
export default async function Placeholder({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  return (
    <SiteShell>
      <main className="mx-auto grid min-h-svh max-w-[720px] place-content-center px-6 text-center">
        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-ink-muted">Placeholder page</p>
        <h1 className="mt-3 font-display text-[clamp(30px,4vw,46px)] font-semibold tracking-[-0.02em]">/{slug.join("/")}</h1>
        <p className="mt-4 text-ink-muted">This demo only builds the hero. Your shop&apos;s own page goes here.</p>
        <Link href="/" className="mt-8 font-semibold text-accent-text underline underline-offset-4">
          Back to the Commander
        </Link>
      </main>
    </SiteShell>
  );
}
