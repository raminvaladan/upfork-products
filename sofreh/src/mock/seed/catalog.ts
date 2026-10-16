/** Builds the static half of the dataset: menu, floor, people, suppliers, roles. */
import { fromUsdCents } from "@/config/currency";
import { roleDefs } from "@/config/permissions";
import { plateTints } from "@/config/theme-presets";
import type { Rng } from "@/lib/rng";
import { dayStart, iso } from "@/lib/time";
import type {
  Branch,
  Category,
  Combo,
  CurrencyCode,
  Customer,
  Ingredient,
  MenuItem,
  ModifierGroup,
  Promotion,
  Register,
  Role,
  StaffMember,
  Station,
  Tier,
  Weekday,
} from "@/mock/types";
import { categoryDefs, comboDefs, groupDefs, itemDefs } from "./menu-data";
import { ingredientDefs } from "./inventory-data";
import { intlFirst, intlLast, persianFirst, persianLast, richCustomerDefs, staffDefs } from "./people-data";

const byId = <T extends { id: string }>(list: T[]) => Object.fromEntries(list.map((x) => [x.id, x])) as Record<string, T>;

export const stationDefs: Station[] = [
  { id: "grill", code: "GR", name: { en: "Grill", fa: "گریل" }, color: "#C8475E", slaWarnMin: 8, slaLateMin: 15 },
  { id: "pizza", code: "PZ", name: { en: "Pizza oven", fa: "تنور پیتزا" }, color: "#C9831A", slaWarnMin: 8, slaLateMin: 15 },
  { id: "fryer", code: "FR", name: { en: "Fryer", fa: "سرخ‌کن" }, color: "#B98A2E", slaWarnMin: 6, slaLateMin: 12 },
  { id: "hot", code: "HL", name: { en: "Hot line", fa: "خط گرم" }, color: "#3F62C4", slaWarnMin: 8, slaLateMin: 15 },
  { id: "cold", code: "CL", name: { en: "Cold", fa: "سرد" }, color: "#3A9462", slaWarnMin: 6, slaLateMin: 12 },
  { id: "pastry", code: "PA", name: { en: "Pastry", fa: "شیرینی و دسر" }, color: "#8656A0", slaWarnMin: 6, slaLateMin: 12 },
  { id: "bar", code: "BR", name: { en: "Bar", fa: "بار" }, color: "#1E97A5", slaWarnMin: 4, slaLateMin: 8 },
  { id: "expo", code: "EX", name: { en: "Expo", fa: "پاس (تحویل)" }, color: "#6E6258", slaWarnMin: 10, slaLateMin: 18 },
];

export const branchDefs: Branch[] = [
  { id: "riverside", name: { en: "Golnar · Riverside", fa: "گلنار · کنار رود" }, address: { en: "14 Golnar Lane, Riverside", fa: "کنار رود، کوچهٔ گلنار، پلاک ۱۴" }, timezone: "", currency: "USD", taxProfileId: "standard", open: true, phone: "+98 21 2260 4410", managerId: "st-sara", seats: 82, overrides: {} },
  { id: "old-town", name: { en: "Golnar · Old Town", fa: "گلنار · بافت قدیم" }, address: { en: "3 Bazaar Arcade, Old Town", fa: "بافت قدیم، پاساژ بازار، پلاک ۳" }, timezone: "", currency: "USD", taxProfileId: "standard", open: true, phone: "+98 21 5560 1180", managerId: "st-omar", seats: 46, overrides: { hours: true, menu: true } },
  { id: "airport", name: { en: "Golnar · Airport Express", fa: "گلنار · اکسپرس فرودگاه" }, address: { en: "Terminal 2, Gate B", fa: "ترمینال ۲، گیت B" }, timezone: "", currency: "USD", taxProfileId: "standard", open: false, phone: "+98 21 4402 0090", seats: 24, overrides: { hours: true, prices: true, printers: true } },
];

export const registerDefs: Register[] = [
  { id: "reg-1", name: { en: "Front counter", fa: "صندوق جلو" }, branchId: "riverside" },
  { id: "reg-2", name: { en: "Bar register", fa: "صندوق بار" }, branchId: "riverside" },
];

export function buildCategories(): Category[] {
  return categoryDefs.map((c, i) => ({
    id: c.id,
    key: c.key,
    name: c.name,
    description: c.description,
    icon: c.icon,
    heroImageId: c.heroItem,
    plateTint: plateTints[c.key],
    angle: c.angle,
    sortOrder: i,
    active: true,
    defaultStationId: c.station,
    defaultCourse: c.course,
    channels: ["dine_in", "takeaway", "delivery", "qr"],
  }));
}

export function buildIngredients(currency: CurrencyCode): Ingredient[] {
  return ingredientDefs.map((d) => ({
    id: d.id,
    name: d.name,
    category: d.category,
    unit: d.unit,
    onHand: d.par,
    par: d.par,
    min: d.min,
    max: d.max,
    costPerUnit: fromUsdCents(d.cost, currency === "USD" ? "USD" : currency),
    supplierId: d.supplierId,
    storage: d.storage,
    batches: [],
    imageId: d.id,
    dailyUsage: d.daily,
  }));
}

/** USD cents of food cost for a recipe, before conversion. */
export function recipeCostUsd(recipe: [string, number][]): number {
  return recipe.reduce((s, [ing, qty]) => s + (ingredientDefs.find((d) => d.id === ing)?.cost ?? 0) * qty, 0);
}

export function buildItems(currency: CurrencyCode, anchor: string, rng: Rng): MenuItem[] {
  const cats = byId(categoryDefs);
  return itemDefs.map((d, i) => {
    const cat = cats[d.cat];
    const price = fromUsdCents(d.price, currency);
    // A short price history: one or two increases over the last year.
    const bumps = rng.int(1, 2);
    const priceHistory = Array.from({ length: bumps + 1 }, (_, k) => ({
      at: iso(dayStart(anchor, -360 + Math.round((k * 330) / (bumps + 1)))),
      amount: fromUsdCents(Math.round(d.price * (1 - 0.06 * (bumps - k))), currency),
    }));
    const costUsd = recipeCostUsd(d.recipe) + (d.cat === "drinks" ? Math.round(d.price * 0.18) : 0);
    return {
      id: d.id,
      sku: `${cat.station.slice(0, 2).toUpperCase()}-${String(100 + i)}`,
      name: { en: d.en, fa: d.fa },
      description: { en: d.dEn, fa: d.dFa },
      categoryId: d.cat,
      images: [d.id],
      price: { amount: price, currency },
      cost: { amount: fromUsdCents(costUsd, currency === "USD" ? "USD" : currency), currency },
      taxClassId: d.cat === "drinks" ? "reduced" : "standard",
      diet: d.diet.includes("contains_meat") || d.diet.includes("seafood") ? d.diet : d.diet,
      allergens: d.allergens,
      spice: d.spice ?? 0,
      calories: d.kcal,
      badges: d.badges ?? [],
      prepMinutes: d.min,
      stationId: d.station,
      defaultCourse: d.course ?? cat.course,
      modifierGroupIds: d.groups,
      recipe: d.recipe.map(([ingredientId, qty]) => ({
        ingredientId,
        qty,
        unit: ingredientDefs.find((x) => x.id === ingredientId)!.unit,
      })),
      availability: { status: "available" },
      visibility: ["dine_in", "takeaway", "delivery", "qr"],
      active: true,
      sortOrder: i,
      updatedAt: iso(dayStart(anchor, -rng.int(2, 90))),
      priceHistory,
    } satisfies MenuItem;
  });
}

export function buildModifierGroups(currency: CurrencyCode): ModifierGroup[] {
  return groupDefs.map((g) => ({
    id: g.id,
    name: { en: g.en, fa: g.fa },
    selection: g.selection,
    required: g.required,
    min: g.min,
    max: g.max,
    active: true,
    options: g.options.map((o) => ({
      id: o.id,
      name: { en: o.en, fa: o.fa },
      priceDelta: { amount: fromUsdCents(o.delta ?? 0, currency), currency },
      isDefault: o.isDefault,
      allowQty: o.allowQty,
    })),
  }));
}

export function buildCombos(currency: CurrencyCode): Combo[] {
  return comboDefs.map((c) => ({
    id: c.id,
    name: { en: c.en, fa: c.fa },
    description: { en: c.dEn, fa: c.dFa },
    imageIds: c.slots.map((s) => s.defaultItemId),
    pricing: c.pricing.type === "fixed" ? { type: "fixed", value: fromUsdCents(c.pricing.value, currency) } : c.pricing,
    schedule: c.schedule as Combo["schedule"],
    channels: ["dine_in", "takeaway", "delivery", "qr"],
    active: true,
    slots: c.slots.map((s) => ({
      id: s.id,
      label: { en: s.en, fa: s.fa },
      categoryIds: s.categoryIds,
      itemIds: s.itemIds,
      defaultItemId: s.defaultItemId,
      required: true,
      upcharges: s.upcharges ? Object.fromEntries(Object.entries(s.upcharges).map(([k, v]) => [k, fromUsdCents(v, currency)])) : undefined,
    })),
  }));
}

export function buildPromotions(currency: CurrencyCode, anchor: string): Promotion[] {
  const m = (c: number) => fromUsdCents(c, currency);
  const all: Promotion["channels"] = ["dine_in", "takeaway", "delivery", "qr"];
  const daily: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
  return [
    { id: "welcome10", kind: "coupon", code: "WELCOME10", name: { en: "Welcome 10 %", fa: "۱۰٪ خوش‌آمد" }, description: { en: "10 % off a guest's first order, up to a cap", fa: "۱۰٪ تخفیف اولین سفارش مهمان، تا سقف مشخص" }, discount: { type: "percent", value: 10, cap: m(800) }, channels: all, perCustomerLimit: 1, used: 0, active: true, startsAt: iso(dayStart(anchor, -200)), imageId: "double-smash-burger" },
    { id: "family15", kind: "coupon", code: "FAMILY15", name: { en: "Family 15 %", fa: "۱۵٪ خانوادگی" }, description: { en: "15 % off family orders over the minimum", fa: "۱۵٪ تخفیف سفارش‌های خانوادگی بالای حداقل مبلغ" }, discount: { type: "percent", value: 15, cap: m(2000) }, minOrder: m(6000), channels: ["dine_in", "takeaway"], usageLimit: 400, used: 0, active: true, startsAt: iso(dayStart(anchor, -150)), imageId: "mixed-grill-platter" },
    { id: "saffron5", kind: "coupon", code: "SAFFRON5", name: { en: "Saffron members $5", fa: "هدیهٔ اعضای زعفرانی" }, description: { en: "A fixed amount off for loyalty members", fa: "مبلغ ثابت تخفیف برای اعضای باشگاه" }, discount: { type: "amount", value: m(500) }, minOrder: m(3000), channels: all, usageLimit: 1000, used: 0, active: true, startsAt: iso(dayStart(anchor, -120)), imageId: "saffron-pistachio-ice-cream" },
    { id: "happy-hour", kind: "happy_hour", name: { en: "Happy hour drinks", fa: "ساعت خوش نوشیدنی" }, description: { en: "20 % off every drink, 15:00–17:00 daily", fa: "۲۰٪ تخفیف همهٔ نوشیدنی‌ها، هر روز ۱۵ تا ۱۷" }, discount: { type: "percent", value: 20 }, scope: { categoryIds: ["drinks"] }, schedule: [{ days: daily, from: "15:00", to: "17:00" }], channels: ["dine_in", "takeaway", "qr"], used: 0, active: true, startsAt: iso(dayStart(anchor, -180)), imageId: "fresh-lemonade" },
    { id: "tuesday-bogo", kind: "bogo", name: { en: "Two-for-one pizza Tuesday", fa: "سه‌شنبه‌های پیتزا: دو تا به قیمت یکی" }, description: { en: "Buy one pizza, get the second free, every Tuesday", fa: "هر سه‌شنبه پیتزای دوم رایگان" }, discount: { type: "percent", value: 100 }, scope: { categoryIds: ["pizza"] }, schedule: [{ days: [2], from: "11:30", to: "23:30" }], channels: ["dine_in", "takeaway"], used: 0, active: true, startsAt: iso(dayStart(anchor, -110)), imageId: "margherita" },
    { id: "lunch-bowl", kind: "combo_price", name: { en: "Lunch Bowl Deal", fa: "منوی ناهار بول" }, description: { en: "Any bowl with a lemonade at a fixed price, weekday lunch", fa: "هر بول با لیموناد به قیمت ثابت، ظهرهای کاری" }, discount: { type: "amount", value: 0 }, schedule: [{ days: [0, 1, 2, 3, 4, 6], from: "11:30", to: "15:00" }], channels: all, used: 0, active: true, startsAt: iso(dayStart(anchor, -90)), imageId: "quinoa-power-bowl" },
    { id: "yalda", kind: "item_discount", name: { en: "Yalda Night desserts", fa: "دسرهای شب یلدا" }, description: { en: "10 % off desserts for the longest night of the year", fa: "۱۰٪ تخفیف دسرها برای بلندترین شب سال" }, discount: { type: "percent", value: 10 }, scope: { categoryIds: ["desserts"] }, channels: all, used: 0, active: true, startsAt: iso(dayStart(anchor, 67)), endsAt: iso(dayStart(anchor, 68)), imageId: "saffron-pistachio-ice-cream" },
    { id: "summer-lemonade", kind: "item_discount", name: { en: "Summer lemonade", fa: "لیموناد تابستانی" }, description: { en: "25 % off fresh lemonade, all summer long", fa: "۲۵٪ تخفیف لیموناد تازه در تمام تابستان" }, discount: { type: "percent", value: 25 }, scope: { itemIds: ["fresh-lemonade"] }, channels: all, used: 0, active: true, startsAt: iso(dayStart(anchor, -115)), endsAt: iso(dayStart(anchor, -23)), imageId: "fresh-lemonade" },
  ];
}

export function buildRoles(): Role[] {
  return roleDefs.map((r) => ({ ...r, id: `role-${r.key}` }));
}

export function buildStaff(anchor: string, currency: CurrencyCode): StaffMember[] {
  return staffDefs.map((s) => ({
    id: s.id,
    name: s.name,
    nameFa: s.nameFa,
    email: `${s.name.split(" ")[0].toLowerCase()}@golnar.example`,
    phone: `+98 912 ${String(100 + (s.pin.charCodeAt(0) * 7) % 900).padStart(3, "0")} ${s.pin}`,
    avatarId: s.id,
    roleId: `role-${s.role}`,
    stationIds: s.stations,
    pin: s.pin,
    status: s.status ?? "active",
    hourlyRate: fromUsdCents(s.rate, currency),
    hiredAt: iso(dayStart(anchor, -s.hiredDaysAgo)),
  }));
}

export type CustomerSeed = Customer & { weight: number; lapsedAfterDay?: number; joinedAfterDay?: number };

export function buildCustomers(rng: Rng, anchor: string): CustomerSeed[] {
  const used = new Set<string>();
  const out: CustomerSeed[] = [];
  for (let i = 0; i < 180; i++) {
    const persian = rng.chance(0.68);
    let first: [string, string];
    let last: [string, string];
    let key: string;
    do {
      first = rng.pick(persian ? persianFirst : intlFirst);
      last = rng.pick(persian ? persianLast : intlLast);
      key = `${first[0]} ${last[0]}`;
    } while (used.has(key));
    used.add(key);
    const rich = i < richCustomerDefs.length ? richCustomerDefs[i] : undefined;
    const phonePrefix = persian || rng.chance(0.7) ? `+98 9${rng.int(10, 39)}` : rng.pick(["+971 50", "+90 532", "+44 7700", "+49 151"]);
    const lapsed = !rich && rng.chance(0.12);
    // Tier and points are lifetime figures (longer than the 120 days of history); visits follow the tier.
    const tier: Tier = rich ? rich.tier : rng.weighted<Tier>(["bronze", "silver", "gold", "saffron"], [62, 27, 9, 2]);
    const points = { bronze: rng.int(20, 320), silver: rng.int(300, 950), gold: rng.int(900, 2300), saffron: rng.int(2200, 5200) }[tier];
    const weight = { bronze: 0.6, silver: 1.3, gold: 2.6, saffron: 4.5 }[tier] * (rich ? 1.6 : rng.float(0.7, 1.3));
    // Some bronze guests are new this season: their first visit falls inside the 120 days of history.
    // (A forked generator, so every other guest comes out exactly as before.)
    const jr = rng.fork(`joined:${i}`);
    const joinedAfterDay = !rich && !lapsed && tier === "bronze" && jr.chance(0.3) ? -jr.int(1, 110) : undefined;
    const since = (daysAgo: number) => joinedAfterDay ?? -daysAgo;
    out.push({
      id: `cu-${String(i + 1).padStart(3, "0")}`,
      name: key,
      nameFa: `${first[1]} ${last[1]}`,
      phone: `${phonePrefix} ${rng.int(100, 999)} ${rng.int(1000, 9999)}`,
      email: rng.chance(0.75) ? `${first[0].toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}.${last[0].toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}@mail.example` : undefined,
      avatarId: undefined,
      tags: rich ? rich.tags : rng.chance(0.25) ? [rng.pick(["Regular", "Takeaway", "Terrace", "Family", "Delivery", "Spicy"])] : [],
      tier,
      points,
      allergies: rich?.allergies ? rich.allergies.map(([allergen, severity]) => ({ allergen, severity })) : [],
      preferences: rich ? { en: rich.prefEn, fa: rich.prefFa } : undefined,
      notes: rich?.notes,
      marketingOptIn: rng.chance(0.62),
      createdAt: iso(dayStart(anchor, since(rng.int(rich ? 200 : 125, 720)))),
      company: rich?.company,
      taxId: rich?.company ? `TX-${rng.int(100000, 999999)}` : undefined,
      preferredTableId: rich?.table?.toLowerCase(),
      pointsLedger: [],
      weight,
      lapsedAfterDay: lapsed || rich?.tags.includes("At risk") ? -rng.int(48, 80) : undefined,
      joinedAfterDay,
    });
  }
  return out;
}

export const indexBy = byId;

export const branchesFor = (currency: CurrencyCode, tz: string): Branch[] => branchDefs.map((b) => ({ ...b, currency, timezone: tz }));
