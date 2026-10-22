import { DuetGlyphs, type DuetAccount, type DuetChannel, type DuetItem, type DuetLabels } from "@/components/duet-sidebar";

/** Demo content only. Playtide, its channels, the people and the titles are made up (see CREDITS.md). */

export type Lang = "en" | "fa" | "de" | "es";

export const LANGS: { value: Lang; label: string; lang: string }[] = [
  { value: "en", label: "English", lang: "en" },
  { value: "fa", label: "فارسی", lang: "fa" },
  { value: "de", label: "Deutsch", lang: "de" },
  { value: "es", label: "Español", lang: "es" },
];

const P = "/duet/";

export const CHANNELS: Record<string, { name: string; avatar: string }> = {
  northbound: { name: "Northbound Kitchen", avatar: `${P}northbound-channel.webp` },
  ada: { name: "Ada Codes", avatar: `${P}ada-channel.webp` },
  fieldnotes: { name: "Field Notes Film", avatar: `${P}fieldnotes-channel.webp` },
  lofi: { name: "Lo-fi Orbit", avatar: `${P}lofi-channel.webp` },
  wren: { name: "Studio Wren", avatar: `${P}wren-channel.webp` },
  tidewater: { name: "Tidewater", avatar: `${P}tidewater-channel.webp` },
  deepfield: { name: "Deep Field", avatar: `${P}deepfield-channel.webp` },
};

export function subscriptions(fresh: boolean): DuetChannel[] {
  return [
    { id: "northbound", ...CHANNELS.northbound, live: true },
    { id: "ada", ...CHANNELS.ada, fresh },
    { id: "fieldnotes", ...CHANNELS.fieldnotes, fresh },
    { id: "lofi", ...CHANNELS.lofi },
    { id: "wren", ...CHANNELS.wren },
  ];
}

type Words = {
  home: string;
  explore: string;
  shorts: string;
  subscriptions: string;
  help: string;
  settings: string;
  logout: string;
};

const WORDS: Record<Lang, Words> = {
  en: { home: "Home", explore: "Explore", shorts: "Shorts", subscriptions: "Subscriptions", help: "Help & info", settings: "Settings", logout: "Log out" },
  fa: { home: "خانه", explore: "کاوش", shorts: "کوتاه‌ها", subscriptions: "اشتراک‌ها", help: "راهنما و اطلاعات", settings: "تنظیمات", logout: "خروج" },
  de: { home: "Start", explore: "Entdecken", shorts: "Shorts", subscriptions: "Abos", help: "Hilfe & Infos", settings: "Einstellungen", logout: "Abmelden" },
  es: { home: "Inicio", explore: "Explorar", shorts: "Shorts", subscriptions: "Suscripciones", help: "Ayuda e info", settings: "Ajustes", logout: "Cerrar sesión" },
};

export function makeItems(lang: Lang, dot: boolean): DuetItem[] {
  const w = WORDS[lang];
  return [
    { id: "home", label: w.home, icon: DuetGlyphs.House, group: "primary", shortcut: "G H" },
    { id: "explore", label: w.explore, icon: DuetGlyphs.Compass, group: "primary", shortcut: "G E" },
    { id: "shorts", label: w.shorts, icon: DuetGlyphs.Shorts, group: "primary", shortcut: "G S" },
    {
      id: "subscriptions",
      label: w.subscriptions,
      icon: DuetGlyphs.Frames,
      group: "primary",
      shortcut: "G U",
      dot,
      channels: subscriptions(true),
      channelsTotal: 12,
    },
    { id: "help", label: w.help, icon: DuetGlyphs.Info, group: "secondary", view: "help" },
    { id: "settings", label: w.settings, icon: DuetGlyphs.Gear, group: "secondary", view: "settings" },
    { id: "logout", label: w.logout, icon: DuetGlyphs.SignOut, group: "secondary", action: "logout" },
  ];
}

export const ACCOUNTS: (DuetAccount & { id: string })[] = [
  { id: "sami", name: "Sami Rowan", handle: "@samirowan", avatar: `${P}sami-avatar.webp`, plan: "Premium", renews: "12 Nov 2026" },
  { id: "mina", name: "Mina Rowe", handle: "@minarowe", avatar: `${P}mina-avatar.webp`, plan: "Premium", renews: "3 Feb 2027" },
  { id: "wren", name: "Studio Wren", handle: "@studiowren", avatar: `${P}wren-avatar.webp`, plan: "Creator", renews: "28 Dec 2026" },
];

export function accountFor(id: string): DuetAccount {
  const me = ACCOUNTS.find((a) => a.id === id) ?? ACCOUNTS[0];
  return { ...me, others: ACCOUNTS.filter((a) => a.id !== me.id).map(({ id, name, handle, avatar }) => ({ id, name, handle, avatar })) };
}

/** Strings for the non-English demos (the rest fall back to English). */
export const LABELS: Partial<Record<Lang, Partial<DuetLabels>>> = {
  fa: {
    nav: "اصلی",
    menu: "منو",
    menuTitle: "منو",
    openMenu: "باز کردن منو",
    closeMenu: "بستن منو",
    pin: "سنجاق کردن منو",
    unpin: "برداشتن سنجاق",
    back: "بازگشت به منو",
    account: "حساب",
    showAll: (n) => `نمایش همه (${n.toLocaleString("fa")})`,
    live: "زنده",
    fresh: "ویدیوی تازه",
    newCount: (label, n) => `${label} · ${n.toLocaleString("fa")} تازه`,
    freshShort: (n) => `${n.toLocaleString("fa")} تازه`,
    yourChannel: "کانال شما",
    switchAccount: "تغییر حساب",
    purchases: "خریدها و عضویت‌ها",
    signOut: "خروج",
    signOutTitle: (brand) => `از ${brand} خارج می‌شوید؟`,
    signOutBody: "هر وقت خواستید دوباره وارد شوید.",
    cancel: "انصراف",
    renews: (d) => `تمدید ${d}`,
    settings: "تنظیمات",
    help: "راهنما و اطلاعات",
    shortcuts: "میانبرهای صفحه‌کلید",
    shortcutToggle: "باز و بسته کردن منو",
    shortcutSearch: "جستجو",
    shortcutBack: "بازگشت، سپس بستن",
    shortcutMove: "حرکت بین آیتم‌ها و دو بخش",
    about: (b) => `درباره ${b}`,
    feedback: "ارسال بازخورد",
    feedbackPlaceholder: "چه چیزی آن را بهتر می‌کند؟",
    feedbackSend: "ارسال",
    feedbackThanks: "ممنون، همه را می‌خوانیم.",
    searchLabel: "جستجو",
    searchPlaceholder: (b) => `جستجو در ${b}`,
  },
  de: {
    menuTitle: "Menü",
    menu: "Menü",
    openMenu: "Menü öffnen",
    closeMenu: "Menü schließen",
    back: "Zurück zum Menü",
    showAll: (n) => `Alle anzeigen (${n})`,
    yourChannel: "Dein Kanal",
    switchAccount: "Konto wechseln",
    purchases: "Käufe & Mitgliedschaften",
    signOut: "Abmelden",
    signOutTitle: (b) => `Von ${b} abmelden?`,
    signOutBody: "Du kannst dich jederzeit wieder anmelden.",
    cancel: "Abbrechen",
    renews: (d) => `Verlängert am ${d}`,
    settings: "Einstellungen",
    help: "Hilfe & Infos",
    shortcuts: "Tastenkürzel",
    feedback: "Feedback senden",
  },
  es: {
    menuTitle: "Menú",
    menu: "Menú",
    openMenu: "Abrir menú",
    closeMenu: "Cerrar menú",
    back: "Volver al menú",
    showAll: (n) => `Ver todo (${n})`,
    yourChannel: "Tu canal",
    switchAccount: "Cambiar de cuenta",
    purchases: "Compras y membresías",
    signOut: "Cerrar sesión",
    signOutTitle: (b) => `¿Cerrar sesión en ${b}?`,
    signOutBody: "Puedes volver a entrar cuando quieras.",
    cancel: "Cancelar",
    renews: (d) => `Se renueva el ${d}`,
    settings: "Ajustes",
    help: "Ayuda e info",
    shortcuts: "Atajos de teclado",
    feedback: "Enviar comentarios",
  },
};

export type Video = { id: string; title: string; channel: keyof typeof CHANNELS; thumb: string; duration: string; views: string; age: string };

export const VIDEOS: Video[] = [
  { id: "v1", title: "Hand-rolled tagliatelle in twelve minutes", channel: "northbound", thumb: `${P}tagliatelle.webp`, duration: "12:08", views: "412K views", age: "2 days ago" },
  { id: "v2", title: "Three days on the glacier lakes route", channel: "fieldnotes", thumb: `${P}glacier-lakes.webp`, duration: "24:51", views: "1.2M views", age: "1 week ago" },
  { id: "v3", title: "Build a command palette from scratch", channel: "ada", thumb: `${P}command-palette.webp`, duration: "38:17", views: "96K views", age: "5 hours ago" },
  { id: "v4", title: "Night drive: two hours of slow beats", channel: "lofi", thumb: `${P}night-drive.webp`, duration: "2:01:44", views: "3.4M views", age: "3 months ago" },
  { id: "v5", title: "A rainy night in the lantern alleys", channel: "fieldnotes", thumb: `${P}lantern-alley.webp`, duration: "9:32", views: "640K views", age: "4 days ago" },
  { id: "v6", title: "Above the Atlantic swell, in 4K", channel: "tidewater", thumb: `${P}atlantic-swell.webp`, duration: "16:20", views: "2.1M views", age: "2 weeks ago" },
  { id: "v7", title: "What a nebula really looks like", channel: "deepfield", thumb: `${P}rosette.webp`, duration: "21:03", views: "880K views", age: "6 days ago" },
  { id: "v8", title: "Autumn forest rain for deep focus", channel: "lofi", thumb: `${P}forest-rain.webp`, duration: "3:00:00", views: "5.6M views", age: "1 year ago" },
  { id: "v9", title: "My quiet desk setup for 2026", channel: "ada", thumb: `${P}desk-setup.webp`, duration: "14:45", views: "210K views", age: "3 weeks ago" },
  { id: "v10", title: "Throwing a moon jar, start to finish", channel: "wren", thumb: `${P}moon-jar.webp`, duration: "27:39", views: "158K views", age: "1 day ago" },
  { id: "v11", title: "The city at night, crossing by crossing", channel: "fieldnotes", thumb: `${P}crossing.webp`, duration: "11:12", views: "730K views", age: "1 month ago" },
  { id: "v12", title: "The only stock recipe you will need", channel: "northbound", thumb: `${P}stock-pot.webp`, duration: "8:54", views: "305K views", age: "5 days ago" },
  { id: "v13", title: "Colour grading on a budget", channel: "fieldnotes", thumb: `${P}grade-on-a-budget.webp`, duration: "19:26", views: "122K views", age: "2 weeks ago" },
  { id: "v14", title: "Blue vinyl sessions, side A", channel: "lofi", thumb: `${P}blue-vinyl.webp`, duration: "46:10", views: "1.9M views", age: "8 months ago" },
  { id: "v15", title: "Alpine dusk, one long take", channel: "tidewater", thumb: `${P}alpine-dusk.webp`, duration: "7:41", views: "268K views", age: "3 weeks ago" },
  { id: "v16", title: "Orion through a backyard telescope", channel: "deepfield", thumb: `${P}orion.webp`, duration: "13:58", views: "455K views", age: "1 month ago" },
];

export const SHORTS = [
  { id: "s1", title: "Night ollie under the lights", thumb: `${P}night-ollie-short.webp`, views: "2.3M" },
  { id: "s2", title: "Four tulips, one pour", thumb: `${P}latte-art-short.webp`, views: "918K" },
  { id: "s3", title: "Pink board, glass wave", thumb: `${P}pink-board-short.webp`, views: "4.1M" },
  { id: "s4", title: "Neon after the rain", thumb: `${P}neon-rain-short.webp`, views: "1.2M" },
  { id: "s5", title: "Bowl air at golden hour", thumb: `${P}bowl-air-short.webp`, views: "760K" },
  { id: "s6", title: "The orange car crossing", thumb: `${P}orange-crossing-short.webp`, views: "533K" },
];
