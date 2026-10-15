"use client";

import { Bell, Check, ChefHat, Clock3, Flame, Loader2, Plus, Search, Settings2, Sparkles, Star, Store, Trash2, TriangleAlert, Users, UtensilsCrossed } from "lucide-react";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { MoneyInput } from "@/components/domain/money-input";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Ready } from "@/components/domain/ready";
import { SectionCard } from "@/components/domain/section-card";
import { StatusChip, toneClasses } from "@/components/domain/status-chip";
import { AllergenIcon, DietIcon } from "@/components/icons/diet";
import { DishArt } from "@/components/media/dish-art";
import { DishPhoto } from "@/components/media/dish-image";
import { Illustration, illustrationNames } from "@/components/media/illustration";
import { OrderKot } from "@/components/print/kot";
import { OrderReceipt } from "@/components/print/receipt";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { presetById, presets, type ChipTone, type PresetId, type TokenSet } from "@/config/theme-presets";
import { useTheme } from "@/hooks/use-theme";
import { Link } from "@/i18n/navigation";
import { contrast } from "@/lib/color";
import { cn } from "@/lib/utils";
import type { Allergen, DietTag } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useUi } from "@/store/ui";

const SECTIONS = ["tokens", "type", "presets", "components", "status", "motion", "icons", "images", "print"] as const;

/** Text/background pairs that must pass WCAG AA (4.5:1 for text). */
const PAIRS: { key: string; fg: keyof TokenSet; bg: keyof TokenSet }[] = [
  { key: "foreground", fg: "foreground", bg: "background" },
  { key: "muted", fg: "mutedForeground", bg: "background" },
  { key: "card", fg: "foreground", bg: "card" },
  { key: "primary", fg: "primaryForeground", bg: "primary" },
  { key: "primaryInk", fg: "primaryInk", bg: "background" },
  { key: "destructive", fg: "destructiveInk", bg: "background" },
  { key: "success", fg: "successInk", bg: "background" },
  { key: "info", fg: "infoInk", bg: "background" },
  { key: "plum", fg: "plumInk", bg: "background" },
  { key: "sidebar", fg: "sidebarForeground", bg: "sidebar" },
];
const TONES: ChipTone[] = ["success", "warning", "danger", "info", "plum", "turquoise", "neutral"];
const DIETS: DietTag[] = ["vegetarian", "vegan", "halal", "gluten_free", "contains_meat", "seafood", "egg"];
const ALLERGENS: Allergen[] = ["gluten", "milk", "eggs", "nuts", "peanuts", "sesame", "soy", "fish"];
const ICONS = [Store, ChefHat, UtensilsCrossed, Users, Bell, Settings2, Clock3, Flame, Star, Search, Plus, Trash2, Check, TriangleAlert, Sparkles];

export function DesignView() {
  return (
    <Ready fallback={<Skeleton className="h-[40rem] w-full" />}>
      <Body />
    </Ready>
  );
}

function Body() {
  const t = useTranslations("ds.system");
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <nav className="sticky top-14 z-20 -mx-1 mb-6 flex gap-1 overflow-x-auto bg-background/90 px-1 py-2 backdrop-blur no-scrollbar" aria-label={t("title")}>
        {SECTIONS.map((s) => (
          <a key={s} href={`#ds-${s}`} className="shrink-0 rounded-full border bg-card px-3 py-1 text-sm hover:bg-muted">
            {t(`sections.${s}`)}
          </a>
        ))}
      </nav>
      <div className="space-y-6">
        <Tokens />
        <Typography />
        <Presets />
        <Components />
        <Status />
        <MotionSamples />
        <Iconography />
        <Images />
        <Print />
      </div>
    </>
  );
}

function Block({ id, title, description, children }: { id: (typeof SECTIONS)[number]; title: string; description?: string; children: ReactNode }) {
  return (
    <div id={`ds-${id}`} className="scroll-mt-28">
      <SectionCard title={title} description={description}>
        {children}
      </SectionCard>
    </div>
  );
}

function Tokens() {
  const t = useTranslations("ds.system");
  const preset = useUi((s) => s.preset);
  const { resolvedTheme } = useTheme();
  const tokens = presetById(preset)[resolvedTheme === "dark" ? "dark" : "light"];
  const swatches: (keyof TokenSet)[] = ["background", "card", "muted", "border", "foreground", "mutedForeground", "primary", "primaryInk", "accent", "destructive", "success", "warning", "info", "plum", "turquoise", "sidebar"];
  return (
    <Block id="tokens" title={t("sections.tokens")} description={t("tokensHint")}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
        {swatches.map((k) => (
          <div key={k} className="overflow-hidden rounded-xl border">
            <span className="block h-14" style={{ backgroundColor: String(tokens[k]) }} />
            <p className="truncate px-2 pt-1.5 font-mono text-[11px] font-semibold">{k}</p>
            <p className="px-2 pb-1.5 font-mono text-[10.5px] text-muted-foreground uppercase">{String(tokens[k])}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {PAIRS.map((p) => {
          const ratio = contrast(String(tokens[p.fg]), String(tokens[p.bg]));
          const pass = ratio >= 4.5;
          return (
            <div key={p.key} className="flex items-center gap-3 rounded-xl border p-2.5" style={{ backgroundColor: String(tokens[p.bg]), color: String(tokens[p.fg]) }}>
              <span className="text-xl font-semibold">Aa</span>
              <span className="min-w-0 flex-1 text-xs">{p.key}</span>
              <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums", pass ? "bg-chip-success text-chip-success-foreground" : "bg-chip-danger text-chip-danger-foreground")}>{ratio.toFixed(1)}:1</span>
            </div>
          );
        })}
      </div>
      <div className="mt-5 flex gap-1.5">
        {tokens.charts.map((c, i) => (
          <span key={i} className="h-8 flex-1 rounded-md" style={{ backgroundColor: c }} title={`chart-${i + 1}`} />
        ))}
      </div>
    </Block>
  );
}

function Typography() {
  const t = useTranslations("ds.system");
  const sizes = ["text-4xl", "text-2xl", "text-lg", "text-base", "text-sm", "text-xs"];
  return (
    <Block id="type" title={t("sections.type")} description={t("typeHint")}>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3" lang="en" dir="ltr">
          <p className="font-display text-5xl font-semibold tracking-tight">Saffron Joojeh</p>
          {sizes.map((s) => (
            <p key={s} className={cn(s, "flex items-baseline gap-3")}>
              <code className="w-20 shrink-0 font-mono text-[11px] text-muted-foreground">{s}</code>
              Charcoal, saffron and good company
            </p>
          ))}
          <p className="font-mono text-sm">INV-2026-0418 · #1167 · 14:05 · $15.50</p>
        </div>
        <div className="space-y-3" lang="fa" dir="rtl">
          <p className="font-display text-5xl font-bold">جوجه‌کباب زعفرانی</p>
          {sizes.map((s) => (
            <p key={s} className={cn(s, "flex items-baseline gap-3")}>
              <code className="w-20 shrink-0 font-mono text-[11px] text-muted-foreground" dir="ltr">
                {s}
              </code>
              زغال، زعفران و همنشینی خوب
            </p>
          ))}
          <p className="text-sm tabular-nums">۲۳ مهر ۱۴۰۵ · ساعت ۲۰:۱۲ · ۱۵٬۵۰۰ تومان</p>
        </div>
      </div>
    </Block>
  );
}

function Presets() {
  const t = useTranslations("ds.system");
  const locale = useLocale() as "en" | "fa";
  const preset = useUi((s) => s.preset);
  const set = useUi((s) => s.set);
  return (
    <Block id="presets" title={t("sections.presets")} description={t("presetsHint")}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {presets.map((p) => (
          <button key={p.id} type="button" onClick={() => set({ preset: p.id as PresetId })} aria-pressed={preset === p.id} className={cn("overflow-hidden rounded-2xl border text-start transition-shadow", preset === p.id && "ring-2 ring-primary")}>
            <div className="flex h-20">
              <span className="flex-1" style={{ backgroundColor: p.light.background }}>
                <span className="m-3 block h-6 w-16 rounded-md" style={{ backgroundColor: p.light.primary }} />
              </span>
              <span className="flex-1" style={{ backgroundColor: p.dark.background }}>
                <span className="m-3 block h-6 w-16 rounded-md" style={{ backgroundColor: p.dark.primary }} />
              </span>
            </div>
            <p className="flex items-center justify-between px-3 py-2 text-sm font-semibold">
              {p.name[locale]}
              {preset === p.id ? <Check className="size-4 text-primary-ink" /> : null}
            </p>
          </button>
        ))}
      </div>
    </Block>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 border-b py-4 first:pt-0 last:border-b-0 last:pb-0 md:grid-cols-[9rem_minmax(0,1fr)] md:items-center">
      <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{label}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function Components() {
  const t = useTranslations("ds.system");
  const [on, setOn] = useState(true);
  const [seg, setSeg] = useState<"day" | "week" | "month">("week");
  const [n, setN] = useState(4);
  const [money, setMoney] = useState<number | undefined>(1550);
  const [slider, setSlider] = useState([40]);
  return (
    <Block id="components" title={t("sections.components")} description={t("componentsHint")}>
      <Row label={t("rows.buttons")}>
        <Button>{t("demo.save")}</Button>
        <Button variant="ink">{t("demo.save")}</Button>
        <Button variant="outline">{t("demo.cancel")}</Button>
        <Button variant="secondary">{t("demo.cancel")}</Button>
        <Button variant="ghost">{t("demo.cancel")}</Button>
        <Button variant="destructive">
          <Trash2 />
          {t("demo.delete")}
        </Button>
        <Button variant="link">{t("demo.link")}</Button>
      </Row>
      <Row label={t("rows.states")}>
        <Button className="ring-[3px] ring-ring/50">{t("demo.focus")}</Button>
        <Button disabled>{t("demo.disabled")}</Button>
        <Button disabled>
          <Loader2 className="animate-spin" />
          {t("demo.loading")}
        </Button>
        {(["soft-success", "soft-warning", "soft-danger", "soft-info", "soft-plum"] as const).map((v) => (
          <Button key={v} variant={v} size="sm">
            {v.replace("soft-", "")}
          </Button>
        ))}
      </Row>
      <Row label={t("rows.inputs")}>
        <Input placeholder={t("demo.placeholder")} className="w-48" />
        <Input defaultValue="Golnar" className="w-40 ring-[3px] ring-ring/50" />
        <Input defaultValue="not-an-email" aria-invalid className="w-40" />
        <Input disabled defaultValue={t("demo.disabled")} className="w-40" />
        <MoneyInput value={money} onChange={setMoney} className="w-36" />
      </Row>
      <Row label={t("rows.choices")}>
        <Select defaultValue="grill">
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["grill", "pizza", "bar"].map((x) => (
              <SelectItem key={x} value={x}>
                {x}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Segmented
          label="range"
          value={seg}
          onChange={setSeg}
          options={[
            { value: "day", label: t("demo.day") },
            { value: "week", label: t("demo.week") },
            { value: "month", label: t("demo.month") },
          ]}
        />
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={on} onCheckedChange={setOn} />
          {t("demo.switch")}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox defaultChecked />
          {t("demo.checkbox")}
        </label>
        <NumberStepper value={n} onChange={setN} min={1} max={12} />
        <Slider value={slider} onValueChange={setSlider} className="w-40" aria-label="slider" />
      </Row>
      <Row label={t("rows.navigation")}>
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">{t("demo.all")}</TabsTrigger>
            <TabsTrigger value="open">{t("demo.open")}</TabsTrigger>
            <TabsTrigger value="done">{t("demo.done")}</TabsTrigger>
          </TabsList>
        </Tabs>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm">
              {t("demo.tooltip")}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t("demo.tooltipBody")}</TooltipContent>
        </Tooltip>
        <Button variant="outline" size="sm" onClick={() => toast.success(t("demo.toast"), { action: { label: t("demo.undo"), onClick: () => undefined } })}>
          {t("demo.showToast")}
        </Button>
      </Row>
      <Row label={t("rows.feedback")}>
        <Progress value={64} className="w-48" />
        <Skeleton className="h-9 w-40" />
        <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          {t("demo.loading")}
        </span>
      </Row>
    </Block>
  );
}

function Status() {
  const t = useTranslations("ds.system");
  const td = useTranslations("data");
  return (
    <Block id="status" title={t("sections.status")} description={t("statusHint")}>
      <div className="flex flex-wrap gap-2">
        {TONES.map((tone) => (
          <StatusChip key={tone} tone={tone} dot>
            {tone}
          </StatusChip>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {TONES.map((tone) => (
          <span key={tone} className={cn("rounded-md px-2 py-1 text-xs font-semibold", toneClasses[tone])}>
            chip-{tone}
          </span>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {DIETS.map((d) => (
          <span key={d} className="inline-flex items-center gap-1.5 text-sm">
            <DietIcon diet={d} className="size-4" />
            {td(`diet.${d}`)}
          </span>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        {ALLERGENS.map((a) => (
          <span key={a} className="inline-flex items-center gap-1.5 text-sm">
            <AllergenIcon allergen={a} className="size-4" />
            {td(`allergen.${a}`)}
          </span>
        ))}
      </div>
    </Block>
  );
}

function MotionSamples() {
  const t = useTranslations("ds.system");
  const [k, setK] = useState(0);
  return (
    <Block id="motion" title={t("sections.motion")} description={t("motionHint")}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Sample label={t("motion.fly")}>
          <motion.span key={`fly-${k}`} initial={{ x: -40, y: 20, scale: 0.6, opacity: 0 }} animate={{ x: 0, y: 0, scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground">
            <UtensilsCrossed className="size-5" />
          </motion.span>
        </Sample>
        <Sample label={t("motion.pulse")}>
          <span className="relative grid size-12 place-items-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-success/40" />
            <span className="size-4 rounded-full bg-success" />
          </span>
        </Sample>
        <Sample label={t("motion.shake")}>
          <motion.span key={`shake-${k}`} animate={{ x: [0, -8, 8, -6, 6, 0] }} transition={{ duration: 0.4 }} className="flex gap-2">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="size-3.5 rounded-full bg-destructive" />
            ))}
          </motion.span>
        </Sample>
        <Sample label={t("motion.sheet")}>
          <motion.span key={`sheet-${k}`} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 32 }} className="h-10 w-28 rounded-t-xl border bg-card shadow-lg" />
        </Sample>
      </div>
      <Button variant="outline" size="sm" className="mt-4" onClick={() => setK((x) => x + 1)}>
        {t("motion.replay")}
      </Button>
    </Block>
  );
}

function Sample({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid h-36 place-items-center rounded-2xl border bg-muted/30">
      {children}
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function Iconography() {
  const t = useTranslations("ds.system");
  return (
    <Block id="icons" title={t("sections.icons")} description={t("iconsHint")}>
      <div className="flex flex-wrap gap-2">
        {ICONS.map((I, i) => (
          <span key={i} className="grid size-11 place-items-center rounded-xl border bg-card">
            <I className="size-5" />
          </span>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-end gap-4">
        {illustrationNames.slice(0, 6).map((n) => (
          <Illustration key={n} name={n} size={96} />
        ))}
        <Button variant="link" asChild>
          <Link href="/art">{t("allArt")}</Link>
        </Button>
      </div>
    </Block>
  );
}

function Images() {
  const t = useTranslations("ds.system");
  const ids = ["koobideh", "margherita", "double-smash-burger", "fresh-lemonade"];
  return (
    <Block id="images" title={t("sections.images")} description={t("imagesHint")}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ids.map((id) => (
          <div key={id} className="grid grid-cols-2 overflow-hidden rounded-2xl border">
            <div className="grid aspect-square place-items-center bg-muted/40">
              <DishArt itemId={id} size={110} />
            </div>
            <DishPhoto itemId={id} className="aspect-square size-full object-cover" sizes="160px" />
            <p className="col-span-2 border-t px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
              {t("drawn")} · {t("photo")} — {id}
            </p>
          </div>
        ))}
      </div>
    </Block>
  );
}

function Print() {
  const t = useTranslations("ds.system");
  const orders = useDb((d) => d.orders);
  const sample = useMemo(
    () =>
      Object.values(orders)
        .filter((o) => o.status === "completed" && o.paymentIds.length && o.channel === "dine_in" && o.lines.filter((l) => l.sentAt).length >= 3)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0],
    [orders],
  );
  if (!sample) return null;
  return (
    <Block id="print" title={t("sections.print")} description={t("printHint")}>
      <div className="flex flex-wrap items-start gap-6 rounded-2xl bg-[repeating-linear-gradient(135deg,var(--muted)_0_8px,transparent_8px_16px)] p-6">
        <div className="w-[80mm] bg-white text-[#1F1A16] shadow-xl" style={{ colorScheme: "light" }}>
          <OrderReceipt orderId={sample.id} />
        </div>
        <div className="w-[80mm] bg-white text-[#1F1A16] shadow-xl" style={{ colorScheme: "light" }}>
          <OrderKot orderId={sample.id} scope="all" />
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">{t("morePrint")}</p>
          {(
            [
              ["/finance/invoices", "invoice"],
              ["/finance/shifts", "zreport"],
              ["/inventory/purchase-orders", "po"],
            ] as const
          ).map(([href, k]) => (
            <Link key={k} href={href} className="block text-primary-ink hover:underline">
              {t(`printLinks.${k}`)}
            </Link>
          ))}
        </div>
      </div>
    </Block>
  );
}

