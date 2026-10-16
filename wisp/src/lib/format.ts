/** Numbers and dates in the interface language, with Western digits everywhere (also in Persian and Arabic). */
export const numberLocale = (locale: string) => `${locale}-u-nu-latn`
export const formatNumber = (n: number, locale: string, opts?: Intl.NumberFormatOptions) => new Intl.NumberFormat(numberLocale(locale), opts).format(n)
