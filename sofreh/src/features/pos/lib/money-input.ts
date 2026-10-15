/** Typed money (Latin or Persian digits, "." or "٫") → minor units. */
export const toMinor = (text: string, decimals: number) =>
  Math.round(Number(text.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace("٫", ".").replace(/[^\d.]/g, "")) * 10 ** decimals) || 0;
