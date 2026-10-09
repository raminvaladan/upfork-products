/**
 * Numbers with a fixed number of decimals and grouped thousands ("98,420.50"). One Intl.NumberFormat per precision,
 * made once: toLocaleString with options builds a new formatter on every call, which a ticker of 14 pairs, twice
 * over, would do every update.
 */
const formats = new Map<number, Intl.NumberFormat>();

export function formatNumber(value: number, decimals = 0): string {
  let f = formats.get(decimals);
  if (!f) formats.set(decimals, (f = new Intl.NumberFormat("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })));
  return f.format(value);
}
