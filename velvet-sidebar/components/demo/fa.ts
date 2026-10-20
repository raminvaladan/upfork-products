import type { VelvetLabels, VelvetSection } from "@/components/velvet-sidebar";

/** Persian copy for the right-to-left demo: the sidebar takes every word through `labels` and the sections. */
export const faLabels: Partial<VelvetLabels> = {
  nav: "اصلی",
  collapse: "جمع کردن",
  expand: "باز کردن",
  collapseSidebar: "جمع کردن نوار کناری",
  expandSidebar: "باز کردن نوار کناری",
  keepOpen: "باز بماند",
  search: "جستجو",
  searchPlaceholder: "جستجو…",
  clearSearch: "پاک کردن جستجو",
  recent: "اخیر",
  trending: "پرطرفدار",
  removeRecent: (q) => `حذف «${q}» از جستجوهای اخیر`,
  pages: "برو به",
  titles: "عنوان‌ها",
  noResults: (q) => `چیزی با «${q}» پیدا نشد. برای جستجوی کامل Enter را بزنید.`,
  switchAccount: "تغییر حساب",
  whoIsWatching: "چه کسی تماشا می‌کند؟",
  manageProfiles: "مدیریت نمایه‌ها",
  kids: "کودک",
  enterPin: (name) => `رمز ${name} را وارد کنید`,
  wrongPin: "رمز درست نبود",
  notifications: "اعلان‌ها",
  unread: (n) => `${n.toLocaleString("fa-IR")} خوانده‌نشده`,
  markAllRead: "همه خوانده شد",
  allCaughtUp: "اعلان تازه‌ای نیست",
  allCaughtUpBody: "قسمت‌های تازه و یادآورها اینجا می‌آیند.",
  signOutQuestion: (brand) => `از ${brand} روی این دستگاه خارج می‌شوید؟`,
  signOut: "خروج",
  signedOut: "خارج شدید",
  cancel: "انصراف",
  resume: "ادامه",
  newCount: (n) => `${n.toLocaleString("fa-IR")} تازه`,
  isNew: "تازه",
  badgeCount: (label, n) => `${label}، ${n.toLocaleString("fa-IR")} مورد تازه`,
  openMenu: "باز کردن منو",
  closeMenu: "بستن منو",
  windowClose: "بستن",
  windowMinimize: "جمع کردن",
  windowZoom: "باز کردن",
  collapsed: "نوار کناری جمع شد",
  expanded: "نوار کناری باز شد",
  switchedTo: (name) => `به ${name} رفتید`,
  markedRead: (n) => `${n.toLocaleString("fa-IR")} اعلان خوانده شد`,
};

const FA: Record<string, string> = {
  menu: "منو",
  discovery: "کشف",
  general: "عمومی",
  home: "خانه",
  continue: "ادامهٔ تماشا",
  list: "فهرست من",
  series: "سریال‌ها",
  movies: "فیلم‌ها",
  games: "بازی‌ها",
  releases: "تازه‌ها",
  popular: "پربیننده‌ها",
  settings: "تنظیمات",
  logout: "خروج",
};

export function toPersian(sections: VelvetSection[]): VelvetSection[] {
  return sections.map((s) => ({
    ...s,
    label: FA[s.id] ?? s.label,
    items: s.items.map((i) => ({ ...i, label: FA[i.id] ?? i.label })),
  }));
}

export const faBrand = { name: "کینورا", monogram: "ک" };
