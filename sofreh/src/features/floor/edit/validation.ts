/** Layout checks before saving: empty or duplicate table codes, overlapping tables, impossible party sizes. */
import type { Layout } from "@/store/actions/floor";
import { boxesOverlap } from "../geometry";
import { tKey, type Key } from "./editor-store";

export type Issue =
  | { kind: "emptyCode"; keys: Key[] }
  | { kind: "duplicate"; keys: Key[]; code: string }
  | { kind: "overlap"; keys: Key[]; a: string; b: string }
  | { kind: "party"; keys: Key[]; code: string }
  | { kind: "noZone"; keys: Key[]; code: string };

export function validate(l: Layout): Issue[] {
  const issues: Issue[] = [];
  const tables = Object.values(l.tables);
  const byCode = new Map<string, string[]>();
  for (const t of tables) {
    const code = t.code.trim().toUpperCase();
    if (!code) {
      issues.push({ kind: "emptyCode", keys: [tKey(t.id)] });
      continue;
    }
    byCode.set(code, [...(byCode.get(code) ?? []), t.id]);
    if (t.minParty > t.maxParty || t.maxParty < 1) issues.push({ kind: "party", keys: [tKey(t.id)], code: t.code });
    if (!l.zones[t.zoneId]) issues.push({ kind: "noZone", keys: [tKey(t.id)], code: t.code });
  }
  for (const ids of byCode.values()) if (ids.length > 1) issues.push({ kind: "duplicate", keys: ids.map(tKey), code: l.tables[ids[0]].code });
  for (let i = 0; i < tables.length; i++)
    for (let j = i + 1; j < tables.length; j++) {
      const a = tables[i];
      const b = tables[j];
      if (boxesOverlap(a, b, 2)) issues.push({ kind: "overlap", keys: [tKey(a.id), tKey(b.id)], a: a.code, b: b.code });
    }
  return issues;
}

/** Keys of everything that has a problem (drawn in pomegranate on the canvas). */
export const issueKeys = (issues: Issue[]) => new Set(issues.flatMap((i) => i.keys));
