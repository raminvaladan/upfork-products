/**
 * Messages are split by namespace, one JSON file per namespace and locale (messages/en/pos.json,
 * messages/fa/pos.json…). Add a namespace here, then run `pnpm i18n:check` to compare the locales.
 */
export const namespaces = [
  "common",
  "data",
  "nav",
  "shell",
  "dashboard",
  "reports",
  "orders",
  "pos",
  "kds",
  "board",
  "display",
  "floor",
  "reservations",
  "menu",
  "inventory",
  "guests",
  "finance",
  "team",
  "settings",
  "guest",
  "auth",
  "onboarding",
  "system",
  "hub",
  "ds",
  "notifications",
  "demo",
  "print",
] as const;

export type Namespace = (typeof namespaces)[number];

export async function loadMessages(locale: string): Promise<Record<string, unknown>> {
  const entries = await Promise.all(
    namespaces.map(async (ns) => [ns, (await import(`./${locale}/${ns}.json`)).default] as const),
  );
  return Object.fromEntries(entries);
}
