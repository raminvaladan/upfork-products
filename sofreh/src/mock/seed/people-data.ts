import type { Allergen, RoleKey, Tier } from "@/mock/types";

export type StaffDef = {
  id: string;
  name: string;
  nameFa: string;
  role: RoleKey;
  stations: string[];
  pin: string;
  rate: number; // USD cents per hour
  hiredDaysAgo: number;
  status?: "active" | "on_leave" | "inactive";
  /** Typical shift: [start hour, end hour] and the weekdays worked (0 = Sunday). */
  shift: [number, number];
  days: number[];
};

/** The signed-in demo user is Sara, the general manager. */
export const DEMO_USER_ID = "st-sara";

export const staffDefs: StaffDef[] = [
  { id: "st-dariush", name: "Dariush Tehrani", nameFa: "داریوش تهرانی", role: "owner", stations: [], pin: "9090", rate: 0, hiredDaysAgo: 1460, shift: [12, 20], days: [1, 3, 5] },
  { id: "st-sara", name: "Sara Rahimi", nameFa: "سارا رحیمی", role: "manager", stations: ["expo"], pin: "1234", rate: 2400, hiredDaysAgo: 980, shift: [14, 23], days: [0, 1, 2, 4, 5, 6] },
  { id: "st-omar", name: "Omar Haddad", nameFa: "عمر حداد", role: "manager", stations: ["expo"], pin: "4321", rate: 2200, hiredDaysAgo: 640, shift: [10, 18], days: [0, 2, 3, 4, 6] },
  { id: "st-mina", name: "Mina Jafari", nameFa: "مینا جعفری", role: "cashier", stations: [], pin: "2468", rate: 1350, hiredDaysAgo: 410, shift: [16, 23], days: [0, 1, 3, 4, 5, 6] },
  { id: "st-lucas", name: "Lucas Moreau", nameFa: "لوکاس مورو", role: "cashier", stations: [], pin: "1357", rate: 1350, hiredDaysAgo: 220, shift: [11, 18], days: [1, 2, 3, 5, 6] },
  { id: "st-arash", name: "Arash Kamali", nameFa: "آرش کمالی", role: "waiter", stations: [], pin: "1122", rate: 1200, hiredDaysAgo: 530, shift: [17, 23], days: [0, 1, 2, 4, 5] },
  { id: "st-niloofar", name: "Niloofar Shams", nameFa: "نیلوفر شمس", role: "waiter", stations: [], pin: "3344", rate: 1200, hiredDaysAgo: 300, shift: [16, 23], days: [0, 2, 3, 5, 6] },
  { id: "st-yuki", name: "Yuki Tanaka", nameFa: "یوکی تاناکا", role: "waiter", stations: [], pin: "5566", rate: 1200, hiredDaysAgo: 180, shift: [17, 23], days: [1, 3, 4, 5, 6] },
  { id: "st-reza", name: "Reza Moradi", nameFa: "رضا مرادی", role: "waiter", stations: [], pin: "7788", rate: 1150, hiredDaysAgo: 95, shift: [11, 17], days: [0, 1, 2, 3, 4] },
  { id: "st-amara", name: "Amara Okafor", nameFa: "آمارا اوکافور", role: "waiter", stations: [], pin: "9900", rate: 1150, hiredDaysAgo: 60, shift: [18, 23], days: [2, 4, 5, 6], status: "active" },
  { id: "st-parisa", name: "Parisa Navabi", nameFa: "پریسا نوابی", role: "host", stations: [], pin: "2580", rate: 1250, hiredDaysAgo: 450, shift: [17, 23], days: [0, 1, 3, 4, 5] },
  { id: "st-elena", name: "Elena Petrova", nameFa: "النا پتروا", role: "host", stations: [], pin: "1470", rate: 1250, hiredDaysAgo: 140, shift: [11, 17], days: [2, 3, 5, 6], status: "on_leave" },
  { id: "st-behrouz", name: "Behrouz Ansari", nameFa: "بهروز انصاری", role: "chef", stations: ["grill"], pin: "3690", rate: 2100, hiredDaysAgo: 1200, shift: [14, 23], days: [0, 1, 2, 4, 5, 6] },
  { id: "st-giulia", name: "Giulia Romano", nameFa: "جولیا رومانو", role: "chef", stations: ["pizza", "pastry"], pin: "1593", rate: 1950, hiredDaysAgo: 700, shift: [15, 23], days: [0, 1, 3, 4, 5, 6] },
  { id: "st-hassan", name: "Hassan Nouri", nameFa: "حسن نوری", role: "chef", stations: ["hot", "fryer", "cold"], pin: "7531", rate: 1850, hiredDaysAgo: 860, shift: [11, 20], days: [0, 1, 2, 3, 5, 6] },
  { id: "st-kaveh", name: "Kaveh Sadeghi", nameFa: "کاوه صادقی", role: "bartender", stations: ["bar"], pin: "8520", rate: 1300, hiredDaysAgo: 380, shift: [16, 23], days: [0, 1, 2, 4, 5, 6] },
];

/** First/last name pools: [Latin, Persian]. */
export const persianFirst: [string, string][] = [
  ["Ali", "علی"], ["Maryam", "مریم"], ["Hossein", "حسین"], ["Fatemeh", "فاطمه"], ["Mohammad", "محمد"], ["Zahra", "زهرا"],
  ["Amir", "امیر"], ["Shirin", "شیرین"], ["Mehdi", "مهدی"], ["Narges", "نرگس"], ["Babak", "بابک"], ["Roya", "رویا"],
  ["Farhad", "فرهاد"], ["Leila", "لیلا"], ["Kamran", "کامران"], ["Azadeh", "آزاده"], ["Siamak", "سیامک"], ["Golnaz", "گلناز"],
  ["Pouya", "پویا"], ["Taraneh", "ترانه"], ["Navid", "نوید"], ["Mahsa", "مهسا"], ["Saeed", "سعید"], ["Elham", "الهام"],
  ["Bahar", "بهار"], ["Sina", "سینا"], ["Ladan", "لادن"], ["Peyman", "پیمان"], ["Hana", "هانا"], ["Arman", "آرمان"],
  ["Yasaman", "یاسمن"], ["Kourosh", "کوروش"], ["Setareh", "ستاره"], ["Milad", "میلاد"], ["Nazanin", "نازنین"], ["Hamed", "حامد"],
];
export const persianLast: [string, string][] = [
  ["Ahmadi", "احمدی"], ["Hosseini", "حسینی"], ["Karimi", "کریمی"], ["Rezaei", "رضایی"], ["Mousavi", "موسوی"], ["Ebrahimi", "ابراهیمی"],
  ["Hashemi", "هاشمی"], ["Rostami", "رستمی"], ["Ghasemi", "قاسمی"], ["Kazemi", "کاظمی"], ["Shirazi", "شیرازی"], ["Tabrizi", "تبریزی"],
  ["Farahani", "فراهانی"], ["Mohammadi", "محمدی"], ["Zand", "زند"], ["Bagheri", "باقری"], ["Amini", "امینی"], ["Najafi", "نجفی"],
  ["Soltani", "سلطانی"], ["Yazdani", "یزدانی"], ["Asadi", "اسدی"], ["Kiani", "کیانی"], ["Mahdavi", "مهدوی"], ["Sharifi", "شریفی"],
];
export const intlFirst: [string, string][] = [
  ["Emma", "اِما"], ["Noah", "نوآ"], ["Sofia", "سوفیا"], ["Liam", "لیام"], ["Mei", "مِی"], ["Kenji", "کنجی"], ["Priya", "پریا"],
  ["Arjun", "آرجون"], ["Fatima", "فاطیما"], ["Youssef", "یوسف"], ["Chloé", "کلوئه"], ["Mateo", "ماتئو"], ["Ana", "آنا"],
  ["Kwame", "کوامه"], ["Ingrid", "اینگرید"], ["Lars", "لارس"], ["Olivia", "اولیویا"], ["Ethan", "ایتن"], ["Aisha", "عایشه"],
  ["Diego", "دیه‌گو"], ["Zeynep", "زینب"], ["Hiro", "هیرو"], ["Nadia", "نادیا"], ["Tomás", "توماس"],
];
export const intlLast: [string, string][] = [
  ["Müller", "مولر"], ["Rossi", "روسی"], ["Garcia", "گارسیا"], ["Nguyen", "نگوین"], ["Kim", "کیم"], ["Silva", "سیلوا"],
  ["Yilmaz", "ییلماز"], ["Sharma", "شارما"], ["Kowalski", "کوالسکی"], ["Dubois", "دوبوا"], ["Johansson", "یوهانسون"],
  ["Mensah", "منسا"], ["Costa", "کوستا"], ["Novak", "نواک"], ["Haddad", "حداد"], ["Okoye", "اوکویه"], ["Park", "پارک"], ["Bianchi", "بیانکی"],
];

export type RichCustomerDef = {
  tier: Tier;
  tags: string[];
  allergies?: [Allergen, "mild" | "severe"][];
  prefEn: string;
  prefFa: string;
  notes?: string;
  company?: string;
  table?: string;
};

/** 30 regulars with full profiles. Names come from the pools; these give them a story. */
export const richCustomerDefs: RichCustomerDef[] = [
  { tier: "saffron", tags: ["VIP", "Regular"], prefEn: "Window table, sparkling water on arrival", prefFa: "میز کنار پنجره، آب گازدار به‌محض رسیدن", table: "T-03", notes: "Celebrates every Nowruz here with family" },
  { tier: "saffron", tags: ["VIP", "Wine-free"], allergies: [["nuts", "severe"]], prefEn: "Severe nut allergy: tell the kitchen every time", prefFa: "حساسیت شدید به آجیل؛ هر بار به آشپزخانه اطلاع دهید", table: "T-06" },
  { tier: "gold", tags: ["Regular", "Business"], prefEn: "Quiet corner for meetings, invoices to the company", prefFa: "گوشهٔ آرام برای جلسه، فاکتور به نام شرکت", company: "Northwind Studio", table: "T-09" },
  { tier: "gold", tags: ["Regular"], prefEn: "Koobideh with extra butter, rice with tahdig", prefFa: "کوبیده با کرهٔ بیشتر، برنج با ته‌دیگ", table: "T-05" },
  { tier: "gold", tags: ["Family"], allergies: [["milk", "mild"]], prefEn: "High chair for the youngest, booth if free", prefFa: "صندلی کودک برای کوچک‌ترین عضو، در صورت امکان باکس", table: "T-10" },
  { tier: "gold", tags: ["Vegetarian"], prefEn: "Vegetarian; loves the Truffle Funghi", prefFa: "گیاه‌خوار؛ عاشق پیتزا قارچ و ترافل" },
  { tier: "saffron", tags: ["VIP", "Birthday"], prefEn: "Birthday in October: dessert on the house", prefFa: "تولد در مهر؛ دسر مهمان رستوران", table: "P-01" },
  { tier: "silver", tags: ["Regular"], allergies: [["gluten", "severe"]], prefEn: "Coeliac: gluten-free bun and crust only", prefFa: "سلیاک؛ فقط نان و خمیر بدون گلوتن" },
  { tier: "silver", tags: ["Takeaway"], prefEn: "Orders takeaway on Thursdays, pays by card", prefFa: "پنجشنبه‌ها بیرون‌بر سفارش می‌دهد، پرداخت با کارت" },
  { tier: "silver", tags: ["Terrace"], prefEn: "Prefers the terrace, even in autumn", prefFa: "تراس را ترجیح می‌دهد، حتی در پاییز", table: "G-03" },
  { tier: "gold", tags: ["Regular", "Bar"], prefEn: "Bar seat, iced latte with oat milk", prefFa: "صندلی بار، آیس لاته با شیر جو دوسر", table: "B-03" },
  { tier: "silver", tags: ["Spicy"], prefEn: "Always asks for Volcano spice", prefFa: "همیشه تندی آتشفشانی می‌خواهد" },
  { tier: "bronze", tags: ["New"], allergies: [["sesame", "mild"]], prefEn: "Avoids sesame", prefFa: "از کنجد پرهیز می‌کند" },
  { tier: "gold", tags: ["Business"], prefEn: "Monthly team lunch for 8, private room", prefFa: "ناهار ماهانهٔ تیم برای ۸ نفر، سالن خصوصی", company: "Atlas Logistics", table: "P-02" },
  { tier: "silver", tags: ["Regular"], prefEn: "Mint doogh, large, light ice", prefFa: "دوغ نعنایی بزرگ، یخ کم" },
  { tier: "saffron", tags: ["VIP", "Anniversary"], prefEn: "Anniversary dinner every spring, flowers on the table", prefFa: "شام سالگرد هر بهار، گل روی میز", table: "T-07" },
  { tier: "bronze", tags: ["Student"], prefEn: "Lunch Bowl Deal most weekdays", prefFa: "بیشتر روزهای کاری منوی ناهار بول" },
  { tier: "silver", tags: ["Vegan"], allergies: [["eggs", "mild"], ["milk", "mild"]], prefEn: "Vegan; no dairy or egg", prefFa: "وگان؛ بدون لبنیات و تخم‌مرغ" },
  { tier: "gold", tags: ["Regular"], allergies: [["fish", "severe"]], prefEn: "Fish allergy; keep salmon away from the plate", prefFa: "حساسیت به ماهی؛ سالمون نزدیک بشقاب نباشد" },
  { tier: "bronze", tags: ["New"], prefEn: "First visit came from the guest QR menu", prefFa: "اولین بار از منوی QR سفارش داد" },
  { tier: "silver", tags: ["Family"], prefEn: "Two kids; Kebab Feast for Two plus fries", prefFa: "دو کودک؛ سفرهٔ کباب دونفره به‌علاوه سیب‌زمینی", table: "T-08" },
  { tier: "gold", tags: ["Wheelchair"], prefEn: "Wheelchair user; table T-04 near the entrance", prefFa: "استفاده از ویلچر؛ میز T-04 نزدیک ورودی", table: "T-04" },
  { tier: "bronze", tags: ["Delivery"], prefEn: "Delivery to the office, ring reception", prefFa: "ارسال به دفتر، با پذیرش تماس بگیرید" },
  { tier: "silver", tags: ["Regular"], prefEn: "Saffron rose tea after every meal", prefFa: "بعد از هر وعده چای زعفران و گل‌محمدی" },
  { tier: "gold", tags: ["Critic"], prefEn: "Writes a food blog; be extra careful with plating", prefFa: "وبلاگ غذا می‌نویسد؛ در چیدمان بشقاب دقت کنید" },
  { tier: "bronze", tags: ["At risk"], prefEn: "Used to come weekly; last visit two months ago", prefFa: "قبلاً هفتگی می‌آمد؛ آخرین بار دو ماه پیش" },
  { tier: "silver", tags: ["Quiet"], prefEn: "Quiet table, away from the bar", prefFa: "میز آرام، دور از بار", table: "T-01" },
  { tier: "saffron", tags: ["VIP"], allergies: [["peanuts", "severe"]], prefEn: "Peanut allergy (EpiPen carried)", prefFa: "حساسیت به بادام‌زمینی (اپی‌پن همراه دارد)" },
  { tier: "bronze", tags: ["New", "Birthday"], prefEn: "Booked a birthday through the website", prefFa: "تولد را از طریق وب‌سایت رزرو کرد" },
  { tier: "silver", tags: ["Takeaway"], prefEn: "Pizza Night every Friday", prefFa: "جمعه‌ها شب پیتزا" },
];
