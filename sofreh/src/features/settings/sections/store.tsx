"use client";

import { Check, ImageIcon, MapPin, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { NumberStepper } from "@/components/domain/number-stepper";
import { useL } from "@/hooks/use-format";
import { LogoMark } from "@/components/brand/logo";
import { DishPhoto } from "@/components/media/dish-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import photos from "@/config/dish-photos.json";
import { cn } from "@/lib/utils";
import type { Settings } from "@/mock/types";
import { Field, SaveBar, SettingsCard, useDraft } from "../kit";

const KEYS = ["storeName", "tagline", "description", "cuisines", "seatingCapacity", "phone", "email", "website", "address", "businessId", "taxId", "socials", "guestMenu"] as const;
const KINDS: Settings["socials"][number]["kind"][] = ["instagram", "telegram", "x", "facebook", "tiktok"];

export function StoreSection() {
  const t = useTranslations("settings.store");
  const l = useL();
  const { draft: d, set, update, dirty, reset } = useDraft(KEYS);
  const [cuisine, setCuisine] = useState("");
  const loc = (k: "storeName" | "tagline" | "description" | "address", lang: "en" | "fa", v: string) => update((x) => void (x[k][lang] = v));

  return (
    <>
      <SettingsCard title={t("brand")} description={t("brandHint")}>
        <div className="grid gap-5 sm:grid-cols-[7rem_minmax(0,1fr)]">
          <Field label={t("logo")}>
            <div className="grid size-28 place-items-center rounded-2xl border bg-[repeating-conic-gradient(var(--muted)_0_25%,transparent_0_50%)] bg-[length:16px_16px]">
              <LogoMark size={72} />
            </div>
          </Field>
          <Field label={t("cover")}>
            <div className="relative h-28 overflow-hidden rounded-2xl border">
              <DishPhoto itemId={d.guestMenu.cover} className="absolute inset-0 size-full object-cover" sizes="480px" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <span className="absolute start-3 bottom-2.5 font-display text-lg font-semibold text-white rtl:font-bold">{l.t(d.storeName)}</span>
              <CoverPicker value={d.guestMenu.cover} onChange={(cover) => set("guestMenu", { ...d.guestMenu, cover })} />
            </div>
          </Field>
          <p className="-mt-3 text-xs text-muted-foreground sm:col-span-2">
            {t("coverHint")} {t("logoHint")}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("nameEn")} htmlFor="st-name">
            <Input id="st-name" value={d.storeName.en} onChange={(e) => loc("storeName", "en", e.target.value)} />
          </Field>
          <Field label={t("nameFa")} htmlFor="st-name-fa">
            <Input id="st-name-fa" dir="rtl" lang="fa" value={d.storeName.fa} onChange={(e) => loc("storeName", "fa", e.target.value)} />
          </Field>
          <Field label={t("tagline")} htmlFor="st-tag">
            <Input id="st-tag" value={d.tagline.en} onChange={(e) => loc("tagline", "en", e.target.value)} />
          </Field>
          <Field label={t("taglineFa")} htmlFor="st-tag-fa">
            <Input id="st-tag-fa" dir="rtl" lang="fa" value={d.tagline.fa} onChange={(e) => loc("tagline", "fa", e.target.value)} />
          </Field>
          <Field label={t("about")} htmlFor="st-about">
            <Textarea id="st-about" rows={3} value={d.description.en} onChange={(e) => loc("description", "en", e.target.value)} />
          </Field>
          <Field label={t("aboutFa")} htmlFor="st-about-fa">
            <Textarea id="st-about-fa" rows={3} dir="rtl" lang="fa" value={d.description.fa} onChange={(e) => loc("description", "fa", e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <Field label={t("cuisines")}>
            <div className="flex flex-wrap items-center gap-1.5">
              {d.cuisines.map((c) => (
                <span key={c} className="inline-flex h-8 items-center gap-1 rounded-full bg-muted ps-3 pe-1 text-sm">
                  {c}
                  <button type="button" onClick={() => set("cuisines", d.cuisines.filter((x) => x !== c))} className="grid size-6 place-items-center rounded-full hover:bg-background" aria-label={`${t("remove")} ${c}`}>
                    <X className="size-3.5" />
                  </button>
                </span>
              ))}
              <form
                className="flex items-center gap-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = cuisine.trim();
                  if (v && !d.cuisines.includes(v)) set("cuisines", [...d.cuisines, v]);
                  setCuisine("");
                }}
              >
                <Input value={cuisine} onChange={(e) => setCuisine(e.target.value)} placeholder={t("addCuisine")} className="h-8 w-40" aria-label={t("addCuisine")} />
                <Button type="submit" size="icon-sm" variant="outline" aria-label={t("addCuisine")}>
                  <Plus />
                </Button>
              </form>
            </div>
          </Field>
          <Field label={t("seating")}>
            <NumberStepper value={d.seatingCapacity} onChange={(v) => set("seatingCapacity", v)} min={1} max={2000} />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard title={t("contact")} description={t("contactHint")}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t("phone")} htmlFor="st-phone">
            <Input id="st-phone" dir="ltr" inputMode="tel" value={d.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field label={t("email")} htmlFor="st-email">
            <Input id="st-email" dir="ltr" inputMode="email" value={d.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label={t("website")} htmlFor="st-web">
            <Input id="st-web" dir="ltr" value={d.website} onChange={(e) => set("website", e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <div className="space-y-4">
            <Field label={t("address")} htmlFor="st-addr">
              <Input id="st-addr" value={d.address.en} onChange={(e) => loc("address", "en", e.target.value)} />
            </Field>
            <Field label={t("addressFa")} htmlFor="st-addr-fa">
              <Input id="st-addr-fa" dir="rtl" lang="fa" value={d.address.fa} onChange={(e) => loc("address", "fa", e.target.value)} />
            </Field>
          </div>
          <Field label={t("map")}>
            <MapArt />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard title={t("social")} description={t("socialHint")}>
        <ul className="space-y-2">
          {d.socials.map((s, i) => (
            <li key={i} className="flex items-center gap-2">
              <Select value={s.kind} onValueChange={(v) => update((x) => void (x.socials[i].kind = v as typeof s.kind))}>
                <SelectTrigger className="w-36" aria-label={t("social")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {KINDS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {t(`socialKinds.${k}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input dir="ltr" value={s.handle} onChange={(e) => update((x) => void (x.socials[i].handle = e.target.value))} aria-label={t(`socialKinds.${s.kind}`)} />
              <Button variant="ghost" size="icon" onClick={() => update((x) => void x.socials.splice(i, 1))} aria-label={t("remove")}>
                <X />
              </Button>
            </li>
          ))}
        </ul>
        <Button variant="outline" size="sm" onClick={() => update((x) => void x.socials.push({ kind: KINDS.find((k) => !x.socials.some((y) => y.kind === k)) ?? "instagram", handle: "@" }))}>
          <Plus />
          {t("addSocial")}
        </Button>
      </SettingsCard>

      <SettingsCard title={t("legal")} description={t("legalHint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("businessId")} htmlFor="st-bid">
            <Input id="st-bid" dir="ltr" className="font-mono" value={d.businessId} onChange={(e) => set("businessId", e.target.value)} />
          </Field>
          <Field label={t("taxId")} htmlFor="st-tid">
            <Input id="st-tid" dir="ltr" className="font-mono" value={d.taxId} onChange={(e) => set("taxId", e.target.value)} />
          </Field>
        </div>
      </SettingsCard>
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => d} />
    </>
  );
}

/** Pick the cover from the real dish photos. */
export function CoverPicker({ value, onChange, className }: { value: string; onChange: (id: string) => void; className?: string }) {
  const t = useTranslations("settings.store");
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="sm" variant="secondary" className={cn("absolute end-2 top-2 h-7 bg-background/85 backdrop-blur", className)}>
          <ImageIcon />
          {t("chooseCover")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] p-2">
        <div className="grid max-h-80 grid-cols-3 gap-1.5 overflow-y-auto p-0.5">
          {Object.keys(photos).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                onChange(id);
                setOpen(false);
              }}
              className={cn("relative aspect-[4/3] overflow-hidden rounded-lg ring-offset-2 ring-offset-popover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", value === id && "ring-2 ring-primary")}
              aria-pressed={value === id}
              aria-label={id.replace(/-/g, " ")}
            >
              <DishPhoto itemId={id} className="size-full object-cover" sizes="120px" />
              {value === id ? (
                <span className="absolute end-1 top-1 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3" />
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** A drawn street map with the river and a pin — a stand-in for a real map embed. */
function MapArt() {
  return (
    <div className="relative h-[8.5rem] overflow-hidden rounded-2xl border bg-[color-mix(in_oklab,var(--chart-2)_10%,var(--card))]">
      <svg viewBox="0 0 220 136" className="absolute inset-0 size-full" aria-hidden>
        <path d="M-10 96 C40 80 70 120 120 100 S190 70 240 86" fill="none" stroke="color-mix(in oklab, var(--chart-4) 45%, transparent)" strokeWidth="14" strokeLinecap="round" />
        <g stroke="var(--border)" strokeWidth="6" strokeLinecap="round">
          <path d="M0 40 H220" />
          <path d="M60 0 V136" />
          <path d="M150 0 L170 136" />
          <path d="M0 10 L120 70" />
        </g>
        <g stroke="var(--card)" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 6">
          <path d="M0 40 H220" />
          <path d="M60 0 V136" />
        </g>
        <g fill="color-mix(in oklab, var(--chart-3) 22%, transparent)">
          <rect x="72" y="8" width="28" height="22" rx="4" />
          <rect x="164" y="8" width="40" height="24" rx="4" />
          <rect x="10" y="50" width="38" height="20" rx="4" />
          <circle cx="190" cy="118" r="10" />
        </g>
      </svg>
      <span className="absolute start-[54%] top-[22%] -translate-x-1/2 rtl:translate-x-1/2">
        <span className="absolute -inset-3 animate-ping rounded-full bg-primary/30" />
        <span className="relative grid size-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg">
          <MapPin className="size-4" />
        </span>
      </span>
    </div>
  );
}
