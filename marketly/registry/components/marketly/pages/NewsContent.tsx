"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { NewsList, NewsRow } from "@/components/marketly/sections/NewsList";
import { Card } from "@/components/marketly/ui/Card";
import { PillTabs } from "@/components/marketly/ui/PillTabs";
import { pages } from "@/lib/marketly/data/copy";
import type { NewsItem } from "@/lib/marketly/data/types";

type Props = { byCategory: Record<string, NewsItem[]>; top: NewsItem[] };

/** Category tabs, the featured story, a two-column list and the "Top stories" rail. */
export function NewsContent({ byCategory, top }: Props) {
  const copy = pages.news;
  const [tab, setTab] = useState(copy.tabs[0]);
  const items = byCategory[tab] ?? byCategory[copy.tabs[0]] ?? [];
  const [featured, ...rest] = items;

  return (
    <div className="page-gutter pb-24">
      <PillTabs tabs={copy.tabs} value={tab} onChange={setTab} className="mt-8" label="Categories" />
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0">
          {featured && (
            <article className="group">
              <Link href="/news" className="block overflow-hidden rounded-card border border-border-subtle bg-chip" aria-label={featured.headline}>
                <Image src="/ideas/idea-02.png" alt="" width={842} height={474} className="aspect-video h-auto w-full object-cover" sizes="(min-width: 1024px) 60vw, 100vw" priority />
              </Link>
              <div className="mt-5">
                <NewsRow item={featured} large />
              </div>
            </article>
          )}
          <NewsList items={rest} columns={2} perColumn={5} className="mt-12" />
        </div>
        <aside>
          <Card title={copy.topStories} className="sticky top-24">
            <ul className="flex flex-col gap-4">
              {top.slice(0, 6).map((item) => (
                <li key={item.id}>
                  <NewsRow item={item} />
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
