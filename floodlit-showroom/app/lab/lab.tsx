"use client";

import { useMemo, useState } from "react";
import { Floodlit } from "../../registry/floodlit";
import type { FloodlitLabels, Shoe } from "../../registry/floodlit/types";
import { varsaShoes } from "../../registry/varsa/demo/varsa-data";

const FARSI: Partial<FloodlitLabels> = {
  room: "دیوار کفش‌ها",
  backToWall: "بازگشت به دیوار",
  hint: "روی قفسه بروید تا روشن شود. کلیک کنید تا جلو بروید.",
  hintTouch: "روی یک جفت بزنید تا جلو بروید.",
  chooseSize: "سایز را انتخاب کنید",
  addToBag: "افزودن به سبد",
  adding: "در حال افزودن",
  inBag: "در سبد شماست",
  addAnother: "یکی دیگر",
  couldNotAdd: "نشد. دوباره بزنید",
  viewBag: "دیدن سبد",
  size: "سایز",
  soldOut: "تمام شد",
  onlyLeft: (n) => `فقط ${n.toLocaleString("fa-IR")} جفت مانده`,
  yourSize: "سایز شما",
  chooseSizeFirst: "اول سایز را انتخاب کنید.",
  materialsAndFit: "جنس و اندازه",
  previous: "جفت قبلی",
  next: "جفت بعدی",
  nowViewing: (name) => `در حال دیدن ${name}`,
  addedLive: (name) => `${name} در سبد شماست`,
  zoomIn: "نگاه نزدیک‌تر",
  zoomOut: "عقب رفتن",
  yourBag: "سبد شما",
  bagEmpty: "سبد شما خالی است.",
  backToRoom: "بازگشت به اتاق",
  subtotal: "جمع",
  checkout: "پرداخت",
  remove: "حذف",
  closeBag: "بستن سبد",
  increase: "یکی بیشتر",
  decrease: "یکی کمتر",
};

const FARSI_NAMES = ["ولارو دو", "سنترا کورت", "تاویک ساق‌بلند", "اوسکانا جاده", "آردان جاده", "بریویک تمرین", "هارو کوهستان", "نوکتان روزانه", "لومئو کوتاه", "هولن باشگاه"];

const formatToman = (amount: number) => `${Math.round(amount * 60000).toLocaleString("fa-IR")} تومان`;

type LabProps = { count: number; theme: "dark" | "light" | "auto"; rtl: boolean; fail: boolean; broken: number; long: boolean; section: boolean; noWorker: boolean };

export default function Lab({ count, theme, rtl, fail, broken, long, section, noWorker }: LabProps) {
  const [failed, setFailed] = useState(false);
  const shoes = useMemo(() => {
    const out: Shoe[] = [];
    for (let i = 0; i < count; i++) {
      const base = varsaShoes[i % varsaShoes.length];
      const round = Math.floor(i / varsaShoes.length);
      const shoe: Shoe = { ...base, id: `${base.id}-${round}`, slug: round ? `${base.slug}-${round}` : base.slug, href: round ? `${base.href}-${round}` : base.href };
      if (rtl) {
        shoe.name = FARSI_NAMES[i % FARSI_NAMES.length];
        shoe.series = "کفش ورزشی";
        shoe.colourName = undefined;
        shoe.description = "زیره‌ای نرم و رویه‌ای سبک، برای راه رفتن و دویدن هر روز.";
        shoe.returnsNote = "بازگشت تا سی روز، بدون هزینه.";
      }
      if (long) shoe.name = `${base.name} with an unreasonably long name for its shelf`;
      if (i === broken) shoe.photo = { ...base.photo, src: "/shoes/not-there-960.webp", srcSet: undefined, large: "/shoes/not-there-2000.webp", shadow: undefined };
      out.push(shoe);
    }
    return out;
  }, [count, broken, long, rtl]);

  const room = (
    <Floodlit
      shoes={shoes}
      theme={theme}
      syncUrl
      worker={!noWorker}
      dir={rtl ? "rtl" : "ltr"}
      labels={rtl ? FARSI : undefined}
      formatPrice={rtl ? formatToman : undefined}
      eyebrow={rtl ? "نشست شبانه" : "The night session"}
      heading={rtl ? "جفت خود را زیر نور انتخاب کنید." : "Pick your pair under the lights."}
      onAddToBag={async () => {
        await new Promise((r) => setTimeout(r, 120));
        if (fail && !failed) {
          setFailed(true);
          throw new Error("The shop did not answer. Your size is still chosen.");
        }
      }}
    />
  );
  if (!section) return room;
  return (
    <main style={{ background: "#fff", color: "#111", fontFamily: "system-ui" }}>
      <div style={{ padding: "48px 24px", minHeight: 500 }}>
        <h1 style={{ margin: 0 }}>A host page</h1>
        <p>Ordinary content above the section.</p>
      </div>
      {room}
      <div style={{ padding: "48px 24px", minHeight: 700 }}>
        <p>Ordinary content below the section.</p>
      </div>
    </main>
  );
}
