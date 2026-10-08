import type { Category, Product } from "./hero.config";

export type SearchItem =
  | { kind: "product"; id: string; href: string; product: Product }
  | { kind: "category"; id: string; href: string; category: Category };

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ");

/**
 * A small fuzzy score: every word of the query must appear in the text, as a substring (best at the start of a
 * word) or failing that as letters in order with few gaps. 0 means no match.
 */
export function scoreText(query: string, text: string): number {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return 0;
  const hay = normalize(text);
  let score = 0;
  for (const w of words) {
    const at = hay.indexOf(w);
    if (at >= 0) {
      const wordStart = at === 0 || hay[at - 1] === " ";
      score += 10 + (wordStart ? 6 : 0) - at * 0.01;
      continue;
    }
    if (w.length < 4) return 0;
    // Letters in order, within one word or across a short span: a typo, not a coincidence.
    let pos = -1;
    let gaps = 0;
    for (const ch of w) {
      const next = hay.indexOf(ch, pos + 1);
      if (next < 0) return 0;
      if (pos >= 0) gaps += next - pos - 1;
      pos = next;
    }
    if (gaps > w.length) return 0;
    score += 4 - gaps * 0.2;
  }
  return score;
}

export function searchCatalog(query: string, products: readonly Product[], categories: readonly Category[]): SearchItem[] {
  if (!query.trim()) return [];
  const label = (id: string) => categories.find((c) => c.id === id)?.label ?? id;
  const scored: { item: SearchItem; score: number }[] = [];
  for (const c of categories) {
    const s = scoreText(query, `${c.label} ${c.id.replace("-", " ")}`);
    if (s > 0) scored.push({ item: { kind: "category", id: `category-${c.id}`, href: `/shop/${c.id}`, category: c }, score: s + 3 });
  }
  for (const p of products) {
    const s = Math.max(scoreText(query, p.name) * 1.2, scoreText(query, `${p.name} ${p.spec} ${label(p.category)}`));
    if (s > 0) scored.push({ item: { kind: "product", id: p.id, href: p.href, product: p }, score: s });
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.item);
}

export function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: price % 1 ? 2 : 0 }).format(price);
}
