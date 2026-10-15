import type { Action, Localized, Resource, Role, RoleKey, SpecialPermission } from "@/mock/types";

export const actions: Action[] = ["view", "create", "edit", "delete", "approve", "export"];

export const resourceGroups: { id: string; name: Localized; resources: { id: Resource; name: Localized }[] }[] = [
  {
    id: "service",
    name: { en: "Service", fa: "سرویس" },
    resources: [
      { id: "pos", name: { en: "POS terminal", fa: "صندوق فروش" } },
      { id: "orders", name: { en: "Orders", fa: "سفارش‌ها" } },
      { id: "kitchen", name: { en: "Kitchen display", fa: "نمایشگر آشپزخانه" } },
      { id: "floor", name: { en: "Floor plan", fa: "نقشهٔ سالن" } },
      { id: "reservations", name: { en: "Reservations", fa: "رزروها" } },
    ],
  },
  {
    id: "menu",
    name: { en: "Menu", fa: "منو" },
    resources: [
      { id: "menu", name: { en: "Menu items", fa: "آیتم‌های منو" } },
      { id: "promotions", name: { en: "Promotions", fa: "تخفیف‌ها و پیشنهادها" } },
    ],
  },
  {
    id: "inventory",
    name: { en: "Inventory", fa: "انبار" },
    resources: [
      { id: "inventory", name: { en: "Stock & recipes", fa: "موجودی و دستور پخت" } },
      { id: "purchasing", name: { en: "Purchasing", fa: "خرید" } },
    ],
  },
  {
    id: "guests",
    name: { en: "Guests", fa: "مهمانان" },
    resources: [
      { id: "customers", name: { en: "Customers", fa: "مشتریان" } },
      { id: "loyalty", name: { en: "Loyalty", fa: "باشگاه مشتریان" } },
      { id: "reviews", name: { en: "Reviews", fa: "نظرات" } },
    ],
  },
  {
    id: "finance",
    name: { en: "Finance", fa: "مالی" },
    resources: [
      { id: "invoices", name: { en: "Invoices", fa: "فاکتورها" } },
      { id: "payments", name: { en: "Payments", fa: "پرداخت‌ها" } },
      { id: "shifts", name: { en: "Cash & shifts", fa: "صندوق و شیفت‌ها" } },
    ],
  },
  {
    id: "team",
    name: { en: "Team", fa: "تیم" },
    resources: [
      { id: "staff", name: { en: "Staff", fa: "کارکنان" } },
      { id: "schedule", name: { en: "Schedule & timeclock", fa: "شیفت‌ها و ورود و خروج" } },
      { id: "roles", name: { en: "Roles & permissions", fa: "نقش‌ها و دسترسی‌ها" } },
    ],
  },
  { id: "settings", name: { en: "Settings", fa: "تنظیمات" }, resources: [{ id: "settings", name: { en: "Settings", fa: "تنظیمات" } }] },
  { id: "reports", name: { en: "Reports", fa: "گزارش‌ها" }, resources: [{ id: "reports", name: { en: "Reports", fa: "گزارش‌ها" } }] },
];

export const allResources: Resource[] = resourceGroups.flatMap((g) => g.resources.map((r) => r.id));

export const specialPermissions: { id: SpecialPermission; name: Localized; description: Localized }[] = [
  { id: "discount_over_limit", name: { en: "Discounts above the limit", fa: "تخفیف بیش از سقف" }, description: { en: "Give manual discounts above the manager-approval limit", fa: "اعمال تخفیف دستی بیشتر از سقف نیازمند تأیید مدیر" } },
  { id: "void_after_send", name: { en: "Void after send", fa: "ابطال پس از ارسال" }, description: { en: "Void lines that are already on the kitchen screen", fa: "ابطال آیتم‌هایی که به آشپزخانه رفته‌اند" } },
  { id: "open_cash_drawer", name: { en: "Open cash drawer", fa: "باز کردن کشوی صندوق" }, description: { en: "Open the drawer without a sale", fa: "باز کردن کشوی پول بدون فروش" } },
  { id: "view_costs", name: { en: "See costs and margins", fa: "دیدن هزینه و حاشیهٔ سود" }, description: { en: "See food cost, margins and supplier prices", fa: "دیدن هزینهٔ مواد، حاشیهٔ سود و قیمت تأمین‌کننده" } },
  { id: "issue_refunds", name: { en: "Issue refunds", fa: "بازپرداخت وجه" }, description: { en: "Refund paid orders and invoices", fa: "بازپرداخت سفارش‌ها و فاکتورهای پرداخت‌شده" } },
  { id: "edit_timeclock", name: { en: "Edit timeclock", fa: "ویرایش ورود و خروج" }, description: { en: "Correct clock-in and clock-out times", fa: "اصلاح زمان ورود و خروج کارکنان" } },
];

const all = (): Partial<Record<Resource, Action[]>> => Object.fromEntries(allResources.map((r) => [r, [...actions]]));
const grant = (map: Partial<Record<Resource, Action[]>>) => map;

export const roleDefs: (Omit<Role, "id"> & { key: RoleKey })[] = [
  {
    key: "owner",
    name: { en: "Owner", fa: "مالک" },
    description: { en: "Everything, including billing, roles and settings", fa: "دسترسی کامل، از جمله صورت‌حساب، نقش‌ها و تنظیمات" },
    color: "#C9831A",
    system: true,
    permissions: all(),
    special: specialPermissions.map((s) => s.id),
    landing: "/dashboard",
  },
  {
    key: "manager",
    name: { en: "Manager", fa: "مدیر" },
    description: { en: "Runs the floor and the back office; approves voids and discounts", fa: "ادارهٔ سالن و دفتر؛ تأیید ابطال‌ها و تخفیف‌ها" },
    color: "#3F62C4",
    system: true,
    permissions: { ...all(), roles: ["view", "create", "edit"], settings: ["view", "edit", "export"] },
    special: specialPermissions.map((s) => s.id),
    landing: "/dashboard",
  },
  {
    key: "cashier",
    name: { en: "Cashier", fa: "صندوق‌دار" },
    description: { en: "Takes orders and payments, runs the cash drawer", fa: "ثبت سفارش و دریافت وجه، مسئول کشوی صندوق" },
    color: "#3A9462",
    system: true,
    permissions: grant({
      pos: ["view", "create", "edit"],
      orders: ["view", "create", "edit"],
      kitchen: ["view"],
      floor: ["view"],
      reservations: ["view"],
      menu: ["view"],
      customers: ["view", "create", "edit"],
      loyalty: ["view", "edit"],
      invoices: ["view", "create"],
      payments: ["view", "create"],
      shifts: ["view", "create", "edit"],
    }),
    special: ["open_cash_drawer"],
    landing: "/pos",
  },
  {
    key: "waiter",
    name: { en: "Waiter", fa: "گارسون" },
    description: { en: "Seats tables, takes orders and fires courses", fa: "نشاندن مهمان، گرفتن سفارش و ارسال دوره‌ها" },
    color: "#1E97A5",
    system: true,
    permissions: grant({
      pos: ["view", "create", "edit"],
      orders: ["view", "create", "edit"],
      kitchen: ["view"],
      floor: ["view", "edit"],
      reservations: ["view"],
      menu: ["view"],
      customers: ["view"],
    }),
    special: [],
    landing: "/floor",
  },
  {
    key: "host",
    name: { en: "Host", fa: "میزبان" },
    description: { en: "Owns reservations, the waitlist and seating", fa: "مسئول رزروها، فهرست انتظار و نشاندن مهمان" },
    color: "#8656A0",
    system: true,
    permissions: grant({
      floor: ["view", "edit"],
      reservations: ["view", "create", "edit", "approve"],
      orders: ["view"],
      customers: ["view", "create", "edit"],
      loyalty: ["view"],
      reviews: ["view"],
    }),
    special: [],
    landing: "/floor",
  },
  {
    key: "chef",
    name: { en: "Chef", fa: "سرآشپز" },
    description: { en: "Runs a station: the kitchen screen, stock and recipes", fa: "مسئول ایستگاه: نمایشگر آشپزخانه، موجودی و دستور پخت" },
    color: "#C8475E",
    system: true,
    permissions: grant({
      kitchen: ["view", "edit", "approve"],
      orders: ["view"],
      menu: ["view", "edit"],
      inventory: ["view", "create", "edit"],
      purchasing: ["view", "create"],
      reports: ["view"],
    }),
    special: ["view_costs"],
    landing: "/kds",
  },
  {
    key: "bartender",
    name: { en: "Bartender", fa: "مسئول بار" },
    description: { en: "Makes drinks, rings up bar tabs and counts bar stock", fa: "تهیهٔ نوشیدنی، ثبت سفارش بار و شمارش موجودی بار" },
    color: "#C9831A",
    system: true,
    permissions: grant({
      kitchen: ["view", "edit"],
      pos: ["view", "create"],
      orders: ["view", "create"],
      menu: ["view"],
      inventory: ["view", "edit"],
    }),
    special: [],
    landing: "/kds",
  },
];
