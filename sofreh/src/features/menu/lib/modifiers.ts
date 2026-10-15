/** Modifier-group rules: per-dish overrides, validation and the price of a selection. */
import type { ModifierGroup } from "@/mock/types";

export type GroupRule = { required: boolean; min: number; max: number };
export type RuleOverride = { required?: boolean; min?: number; max?: number };

/** The rule a dish actually uses: the group's, with the dish's overrides on top. */
export function ruleFor(group: Pick<ModifierGroup, "required" | "min" | "max" | "selection">, override?: RuleOverride): GroupRule {
  const required = override?.required ?? group.required;
  const min = override?.min ?? group.min;
  const max = group.selection === "single" ? 1 : (override?.max ?? group.max);
  return { required, min: required ? Math.max(1, min) : min, max };
}

export type RuleIssue = "maxBelowMin" | "singleMax" | "minAboveOptions" | "noOptions" | "requiredMinZero";

/** Problems with a group's rules (empty = valid). */
export function ruleIssues(g: { selection: "single" | "multi"; required: boolean; min: number; max: number; optionCount: number }): RuleIssue[] {
  const out: RuleIssue[] = [];
  if (g.optionCount === 0) out.push("noOptions");
  if (g.max < g.min) out.push("maxBelowMin");
  if (g.selection === "single" && g.max !== 1) out.push("singleMax");
  if (g.min > g.optionCount && g.optionCount > 0) out.push("minAboveOptions");
  if (g.required && g.min < 1) out.push("requiredMinZero");
  return out;
}

export type Selection = Record<string, Record<string, number>>;

/** Starts with each group's default options picked. */
export function defaultSelection(groups: Pick<ModifierGroup, "id" | "options">[]): Selection {
  return Object.fromEntries(groups.map((g) => [g.id, Object.fromEntries(g.options.filter((o) => o.isDefault).map((o) => [o.id, 1]))]));
}

export const pickedCount = (sel: Record<string, number> | undefined) => Object.values(sel ?? {}).reduce((s, q) => s + (q > 0 ? 1 : 0), 0);

export function selectionDelta(groups: ModifierGroup[], sel: Selection): number {
  let total = 0;
  for (const g of groups) for (const o of g.options) total += (sel[g.id]?.[o.id] ?? 0) * o.priceDelta.amount;
  return total;
}
