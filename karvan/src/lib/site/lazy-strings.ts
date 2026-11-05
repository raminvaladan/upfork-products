/** Which message namespaces arrive with which on-intent panel, as `/api/shell/<locale>/<key>`. No imports: the route and the client both read this. */
export const LAZY_STRINGS = {
  menus: ["menus", "localeSwitch"],
  popovers: ["popovers", "localeSwitch"],
  palette: ["palette"],
  concierge: ["concierge"],
  demo: ["demo", "routes"],
  customizer: ["customizer"],
  dock: ["dock"],
  search: ["search"],
  toursPanels: ["toursPanels"],
  documents: ["documents"],
} as const

export type LazyStrings = keyof typeof LAZY_STRINGS
