/**
 * The item editor's form: its shape, validation (messages are keys in menu.validation, so they show in the
 * viewer's language) and the conversions to and from a MenuItem.
 */
import { z } from "zod";
import type { Allergen, Badge, Category, Channel, Course, DietTag, Ingredient, MenuItem, Unit } from "@/mock/types";
import { costMode, recipeCost, stockQty } from "../lib/costing";

export const NAME_MAX = 90;

const localized = (required: boolean) =>
  z.object({
    en: required ? z.string().trim().min(1, "nameEnRequired").max(NAME_MAX, "tooLong") : z.string().trim().max(NAME_MAX, "tooLong"),
    fa: required ? z.string().trim().min(1, "nameFaRequired").max(NAME_MAX, "tooLong") : z.string().trim().max(NAME_MAX, "tooLong"),
  });

const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;

export const itemSchema = z
  .object({
    name: localized(true),
    description: localized(false),
    sku: z.string().trim().min(1, "skuRequired").max(24, "tooLong"),
    categoryId: z.string().min(1, "categoryRequired"),
    stationId: z.string().min(1, "stationRequired"),
    prepMinutes: z.number().int().min(0, "prepRange").max(240, "prepRange"),
    defaultCourse: z.enum(["starter", "main", "dessert", "drink"]),
    badges: z.array(z.enum(["bestseller", "new", "chef", "seasonal"])),
    diet: z.array(z.enum(["vegetarian", "vegan", "halal", "gluten_free", "contains_meat", "seafood", "egg"])),
    allergens: z.array(z.string()),
    spice: z.number().int().min(0).max(3),
    calories: z.number().int().min(0, "caloriesRange").max(5000, "caloriesRange").nullable(),
    visibility: z.array(z.enum(["dine_in", "takeaway", "delivery", "qr"])),
    active: z.boolean(),
    price: z.number({ error: "priceRequired" }).int().min(1, "priceRequired"),
    channelPrices: z.array(z.object({ channel: z.enum(["dine_in", "takeaway", "delivery", "qr"]), on: z.boolean(), amount: z.number().int().min(0) })),
    taxClassId: z.string().min(1),
    costSource: z.enum(["recipe", "manual"]),
    manualCost: z.number().int().min(0),
    images: z.array(z.string()),
    modifierGroupIds: z.array(z.string()),
    modifierOverrides: z.record(z.string(), z.object({ required: z.boolean().optional(), min: z.number().int().min(0).optional(), max: z.number().int().min(0).optional() })),
    recipe: z.array(z.object({ ingredientId: z.string().min(1, "ingredientRequired"), qty: z.number().positive("qtyPositive"), unit: z.enum(["g", "kg", "ml", "l", "pc"]), wastePct: z.number().min(0).max(90).optional() })),
    availability: z.enum(["available", "86", "hidden"]),
    schedule: z.array(z.object({ days: z.array(z.number().int().min(0).max(6)).min(1, "daysRequired"), from: z.string().regex(timeRe, "timeInvalid"), to: z.string().regex(timeRe, "timeInvalid") })),
    season: z.object({ on: z.boolean(), from: z.string(), to: z.string() }),
    autoEightySix: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (!v.visibility.length) ctx.addIssue({ code: "custom", path: ["visibility"], message: "channelRequired" });
    v.schedule.forEach((r, i) => {
      if (r.from === r.to) ctx.addIssue({ code: "custom", path: ["schedule", i, "to"], message: "timeSame" });
    });
    for (const [id, o] of Object.entries(v.modifierOverrides))
      if (o.min !== undefined && o.max !== undefined && o.max < o.min) ctx.addIssue({ code: "custom", path: ["modifierOverrides", id, "max"], message: "maxBelowMin" });
    if (v.season.on && (!v.season.from || !v.season.to)) ctx.addIssue({ code: "custom", path: ["season", "to"], message: "seasonRequired" });
  });

export type ItemForm = z.infer<typeof itemSchema>;

const ALL: Channel[] = ["dine_in", "takeaway", "delivery", "qr"];

export function toForm(item: MenuItem, ingredients: Record<string, Ingredient>): ItemForm {
  return {
    name: { ...item.name },
    description: { ...item.description },
    sku: item.sku,
    categoryId: item.categoryId,
    stationId: item.stationId,
    prepMinutes: item.prepMinutes,
    defaultCourse: item.defaultCourse,
    badges: [...item.badges],
    diet: [...item.diet],
    allergens: [...item.allergens],
    spice: item.spice,
    calories: item.calories ?? null,
    visibility: [...item.visibility],
    active: item.active,
    price: item.price.amount,
    channelPrices: ALL.map((channel) => ({ channel, on: !!item.channelPrices?.[channel], amount: item.channelPrices?.[channel]?.amount ?? item.price.amount })),
    taxClassId: item.taxClassId,
    costSource: costMode(item, ingredients),
    manualCost: item.cost?.amount ?? recipeCost(item.recipe, ingredients),
    images: [...item.images],
    modifierGroupIds: [...item.modifierGroupIds],
    modifierOverrides: structuredClone(item.modifierOverrides ?? {}),
    recipe: item.recipe.map((r) => ({ ...r })),
    availability: item.availability.status,
    schedule: (item.schedule ?? []).map((r) => ({ ...r, days: [...r.days] })),
    season: { on: !!item.season, from: item.season?.from ?? "", to: item.season?.to ?? "" },
    autoEightySix: item.autoEightySix !== false,
  };
}

/** Back to a MenuItem. Recipe lines are stored in the ingredient's stock unit (what stock and auto-86 count in). */
export function fromForm(v: ItemForm, base: MenuItem, ingredients: Record<string, Ingredient>): MenuItem {
  const currency = base.price.currency;
  const recipe = v.recipe.map((r) => {
    const ing = ingredients[r.ingredientId];
    return { ingredientId: r.ingredientId, qty: +stockQty(r, ing).toFixed(4), unit: (ing?.unit ?? r.unit) as Unit, ...(r.wastePct ? { wastePct: r.wastePct } : {}) };
  });
  const cost = v.costSource === "recipe" ? recipeCost(recipe, ingredients) : v.manualCost;
  const channelPrices = Object.fromEntries(v.channelPrices.filter((c) => c.on).map((c) => [c.channel, { amount: c.amount, currency }]));
  const wasAuto86 = base.availability.status === "86" && base.availability.auto86;
  return {
    ...base,
    name: { en: v.name.en.trim(), fa: v.name.fa.trim() },
    description: { en: v.description.en.trim(), fa: v.description.fa.trim() },
    sku: v.sku.trim(),
    categoryId: v.categoryId,
    stationId: v.stationId,
    prepMinutes: v.prepMinutes,
    defaultCourse: v.defaultCourse as Course,
    badges: v.badges as Badge[],
    diet: v.diet as DietTag[],
    allergens: v.allergens as Allergen[],
    spice: v.spice as MenuItem["spice"],
    calories: v.calories ?? undefined,
    visibility: v.visibility as Channel[],
    active: v.active,
    price: { amount: v.price, currency },
    channelPrices: Object.keys(channelPrices).length ? channelPrices : undefined,
    taxClassId: v.taxClassId,
    costSource: v.costSource,
    cost: { amount: cost, currency },
    images: v.images,
    modifierGroupIds: v.modifierGroupIds,
    modifierOverrides: Object.keys(v.modifierOverrides).length ? v.modifierOverrides : undefined,
    recipe,
    availability:
      v.availability === base.availability.status ? base.availability : v.availability === "86" ? { status: "86", reason: wasAuto86 ? base.availability.reason : undefined } : { status: v.availability },
    schedule: v.schedule.length ? (v.schedule as MenuItem["schedule"]) : undefined,
    season: v.season.on ? { from: v.season.from, to: v.season.to } : undefined,
    autoEightySix: v.autoEightySix ? undefined : false,
  };
}

/** A blank dish for "New item", taking its station and course from the category. */
export function blankItem(id: string, cat: Category | undefined, currency: MenuItem["price"]["currency"], at: string, sortOrder: number): MenuItem {
  return {
    id,
    sku: `NEW-${String(sortOrder + 100)}`,
    name: { en: "", fa: "" },
    description: { en: "", fa: "" },
    categoryId: cat?.id ?? "",
    images: [],
    price: { amount: 0, currency },
    taxClassId: "standard",
    diet: [],
    allergens: [],
    spice: 0,
    badges: ["new"],
    prepMinutes: 10,
    stationId: cat?.defaultStationId ?? "",
    defaultCourse: cat?.defaultCourse ?? "main",
    modifierGroupIds: [],
    recipe: [],
    availability: { status: "available" },
    visibility: cat?.channels.length ? [...cat.channels] : ALL,
    active: true,
    sortOrder,
    updatedAt: at,
    costSource: "recipe",
  };
}
