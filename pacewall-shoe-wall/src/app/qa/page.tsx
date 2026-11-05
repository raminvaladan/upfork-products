"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState } from "react";
import { ShoeWall, type Shoe, type ShoeDensity, type ShoeWallLabels } from "@/components/shoe-wall";
import { shoes } from "@/data/shoes";

/**
 * A test bench only: repeats the shoes to reach a high count, for stress tests.
 * Never shown in a demo and left out of the registry. Repeats do not belong on a real wall.
 *
 *   ?count ?density ?theme ?seed ?more   the wall itself
 *   ?fail=1 ?wait=ms                     a rejected add, a slow add
 *   ?sync=1                              write the open shoe into the address
 *   ?rtl=1                               Persian labels and prices, right to left
 *   ?long=1                              very long names
 */
const toman = new Intl.NumberFormat("fa-IR");

const persian: Partial<ShoeWallLabels> = {
  eyebrow: "تازه‌های پاییز",
  heading: "یکی را از دیوار بردار.",
  pairs: (count) => `${toman.format(count)} جفت`,
  sortLabel: "ترتیب",
  sortNames: { featured: "پیشنهادی", newest: "تازه‌ترین", "price-asc": "ارزان به گران", "price-desc": "گران به ارزان", colour: "رنگ" },
  allCategories: "همه",
  yourSize: "سایز شما",
  anySize: "هر سایزی",
  clearSize: "پاک کردن سایز",
  densityLabel: "تراکم دیوار",
  densityNames: { l: "بزرگ", m: "متوسط", s: "کوچک" },
  shuffle: "درهم",
  originalOrder: "ترتیب اصلی",
  sound: "صدا",
  filter: "فیلتر",
  filterDone: "تمام",
  seeAll: (count) => (count ? `دیدن هر ${toman.format(count)} جفت` : "دیدن همه"),
  soldOut: "تمام شد",
  newShoe: "تازه",
  wasPrice: "قبلاً",
  emptyTitle: "این سایز روی دیوار نیست",
  emptyBody: "سایز دیگری را امتحان کن یا همه را برگردان.",
  emptyClear: "پاک کردن فیلترها",
  noShoesTitle: "دیوار فعلاً خالی است",
  noShoesBody: "جفت‌های تازه به‌زودی می‌رسند.",
  announceShuffled: (count) => `${toman.format(count)} جفت درهم شد`,
  announceSorted: (count, sort) => `${toman.format(count)} جفت به ترتیب ${sort}`,
  announceFiltered: (count) => `${toman.format(count)} جفت روی دیوار`,
  announceDensity: (name) => `تراکم دیوار ${name}`,
  announceAdded: (name, size) => `${name} سایز ${size} به کیف اضافه شد`,
  announceOpened: (name) => `${name} باز شد`,
  back: "بازگشت به دیوار",
  previous: "جفت قبلی",
  next: "جفت بعدی",
  close: "بستن",
  size: "سایز",
  sizeEcho: (system, size) => `سایز · ${system} ${size}`,
  sizeSystem: "نظام سایز",
  sizeGuide: "راهنمای سایز",
  onlyLeft: (count) => `فقط ${toman.format(count)} جفت مانده`,
  chooseSizeHint: "اول سایز را انتخاب کن",
  chooseSize: "سایزت را انتخاب کن",
  addToBag: "افزودن به کیف",
  adding: "در حال افزودن",
  inBag: "در کیف شماست",
  addAnother: "یکی دیگر",
  addFailed: "نشد. دوباره امتحان کن",
  addFailedReason: "به کیف نرسید. سایزت نگه داشته شد.",
  soldOutButton: "تمام شد",
  viewBag: "دیدن کیف",
  viewFullDetails: "جزئیات کامل",
  views: "نماهای این کفش",
  bagTitle: "کیف شما",
  bagEmpty: "کیف هنوز خالی است.",
  bagRemove: (name) => `حذف ${name}`,
  bagQuantity: "تعداد",
  bagSubtotal: "جمع",
  bagCheckout: "پرداخت",
  bagClose: "بستن کیف",
};

function Bench() {
  const params = useSearchParams();
  const count = Number(params.get("count") ?? 18);
  const density = (params.get("density") ?? "m") as ShoeDensity;
  const theme = (params.get("theme") ?? "light") as "light" | "dark" | "auto";
  const seed = Number(params.get("seed") ?? 7);
  const more = params.get("more");
  const fail = params.get("fail");
  const rtl = params.get("rtl") === "1";
  const long = params.get("long") === "1";
  const bagAt = useRef<HTMLButtonElement>(null);
  const [bag, setBag] = useState(0);
  const list = useMemo<Shoe[]>(
    () =>
      Array.from({ length: count }, (_, i) => {
        const base = shoes[i % shoes.length];
        const round = Math.floor(i / shoes.length);
        const shoe =
          round === 0 ? base : { ...base, id: `${base.id}-${round}`, slug: `${base.slug}-${round}`, href: `${base.href}-${round}`, price: base.price + round * 3 };
        return long ? { ...shoe, name: `${shoe.name} with an extremely long name that no ticket could ever hold on one line` } : shoe;
      }),
    [count, long],
  );
  return (
    <main style={{ minHeight: "100vh", background: theme === "dark" ? "#121315" : "#ecebe6" }}>
      <button ref={bagAt} type="button" data-testid="qa-bag" aria-label={`Bag, ${bag}`} style={{ position: "fixed", top: 8, insetInlineEnd: 8, zIndex: 60, background: "#fff", color: "#111", padding: "4px 10px" }}>
        {bag}
      </button>
      <ShoeWall
        shoes={list}
        headingLevel={1}
        defaultDensity={density}
        theme={theme}
        seed={seed}
        dir={rtl ? "rtl" : undefined}
        labels={rtl ? persian : undefined}
        formatPrice={rtl ? (amount) => `${toman.format(amount * 1000)} تومان` : undefined}
        moreHref={more ? "#all" : undefined}
        totalCount={more ? Number(more) : undefined}
        syncUrl={params.get("sync") === "1"}
        bagAnchor={() => bagAt.current}
        onAddToBag={async () => {
          await new Promise((resolve) => setTimeout(resolve, Number(params.get("wait") ?? 100)));
          if (fail) throw new Error("The test bench refused this add.");
          setBag((n) => n + 1);
        }}
      />
    </main>
  );
}

export default function QaPage() {
  return (
    <Suspense>
      <Bench />
    </Suspense>
  );
}
