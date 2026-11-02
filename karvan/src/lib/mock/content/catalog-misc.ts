import type { RegionRecord, TravelStyleRecord } from "@/lib/schemas/catalog"

/** The eight ways a trip can be shaped, as the shop's filters and style pages show them. */
export const travelStyles: TravelStyleRecord[] = [
  {
    slug: "adventure",
    name: { en: "Adventure", fa: "ماجراجویی" },
    tagline: { en: "Trails, summits and long days outdoors.", fa: "مسیرهای کوهستانی، قله‌ها و روزهای طولانی در طبیعت." },
    description: {
      en: "Hiking, kayaking and wild places, with guides who know the ground and the weather. The pace is active, the hotels are comfortable, and every day ends with a proper meal.",
      fa: "پیاده‌روی، کایاک و جاهای وحشی، با راهنماهایی که زمین و هوا را می‌شناسند. ریتم سفر پرجنب‌وجوش است، هتل‌ها راحت‌اند و هر روز با یک شام درست‌وحسابی تمام می‌شود.",
    },
    photoId: "style-adventure",
  },
  {
    slug: "cultural",
    name: { en: "Culture and history", fa: "فرهنگ و تاریخ" },
    tagline: { en: "Old cities, museums and tables that each have a story.", fa: "شهرهای قدیمی، موزه‌ها و سفره‌هایی که هر کدام قصه‌ای دارند." },
    description: {
      en: "Old cities, museums, markets and the people who keep their crafts alive. Our guides have studied what they show you, and there is always time for a coffee between two sights.",
      fa: "شهرهای قدیمی، موزه‌ها، بازارها و کسانی که صنعت‌های سنتی را زنده نگه داشته‌اند. راهنماهای ما خودشان آنچه را نشانتان می‌دهند خوانده‌اند و میان دو دیدنی همیشه وقتی برای یک قهوه هست.",
    },
    photoId: "style-cultural",
  },
  {
    slug: "beach",
    name: { en: "Beach and sea", fa: "ساحل و دریا" },
    tagline: { en: "Sand, warm water and days without a watch.", fa: "شن، آب گرم و روزهایی بدون ساعت." },
    description: {
      en: "Warm water, reefs to snorkel and beaches that are not crowded. We choose places for the sea first and the nightlife a long way second.",
      fa: "آب گرم، صخره‌های مرجانی برای شنا با ماسک و ساحل‌هایی که شلوغ نیستند. جاها را اول به خاطر دریا انتخاب می‌کنیم و بعد، خیلی دورتر، به خاطر شب‌گردی.",
    },
    photoId: "style-beach",
  },
  {
    slug: "honeymoon",
    name: { en: "Honeymoon", fa: "ماه عسل" },
    tagline: { en: "Trips for two, without a hurry.", fa: "سفرهایی برای دو نفر، بدون عجله." },
    description: {
      en: "Rooms with a view, dinners you do not have to share with a group, and days that start late. Anniversaries and second honeymoons are welcome too.",
      fa: "اتاق‌هایی رو به منظره، شام‌هایی که لازم نیست با گروه بخورید و روزهایی که دیر شروع می‌شوند. سالگرد ازدواج و ماه عسل دوم هم جا دارد.",
    },
    photoId: "style-honeymoon",
  },
  {
    slug: "wildlife",
    name: { en: "Wildlife", fa: "حیات وحش" },
    tagline: { en: "Safari, forest and reef, with guides who know the animals.", fa: "سافاری، جنگل و صخره‌های مرجانی، با راهنمایی که حیوان‌ها را می‌شناسد." },
    description: {
      en: "Early drives, quiet boats and guides who read tracks and behaviour. We keep vehicles and groups small, so the animals stay relaxed and you see more.",
      fa: "گشت‌های صبح زود، قایق‌های بی‌صدا و راهنماهایی که رد پا و رفتار حیوان‌ها را می‌خوانند. خودروها و گروه‌ها را کوچک نگه می‌داریم تا حیوان‌ها آرام بمانند و شما بیشتر ببینید.",
    },
    photoId: "style-wildlife",
  },
  {
    slug: "family",
    name: { en: "Family", fa: "خانوادگی" },
    tagline: { en: "Trips that suit the children and the grown-ups alike.", fa: "سفرهایی که هم بچه‌ها را راضی می‌کند و هم بزرگ‌ترها را." },
    description: {
      en: "Shorter days, hands-on stops and rooms that sleep the whole family together. Our guides are used to children's questions and know when to stop for ice cream.",
      fa: "روزهای کوتاه‌تر، توقف‌هایی که بچه‌ها در آن کار دستی می‌کنند و اتاق‌هایی که همهٔ خانواده در آن جا می‌شوند. راهنماهای ما به سؤال بچه‌ها عادت دارند و می‌دانند کی باید برای بستنی ایستاد.",
    },
    photoId: "style-family",
  },
  {
    slug: "wellness",
    name: { en: "Wellness", fa: "آرامش و سلامت" },
    tagline: { en: "Yoga, hammam, slow walks and enough sleep.", fa: "یوگا، حمام، پیاده‌روی آرام و خواب کافی." },
    description: {
      en: "Hammams, massage, yoga and long meals of simple food, in places where it is easy to switch off. The pace is slow, and no day asks for an early alarm unless you want one.",
      fa: "حمام، ماساژ، یوگا و سفره‌های بلند غذای ساده، در جاهایی که خاموش کردن ذهن آسان است. ریتم آهسته است و هیچ روزی زنگ ساعت صبح زود نمی‌خواهد، مگر خودتان بخواهید.",
    },
    photoId: "style-wellness",
  },
  {
    slug: "luxury",
    name: { en: "Luxury", fa: "لوکس" },
    tagline: { en: "The best room, the best table, and someone to arrange it all.", fa: "بهترین اتاق، بهترین میز، و کسی که همه‌چیز را هماهنگ می‌کند." },
    description: {
      en: "Small, excellent hotels, private guides and cars, and tables booked weeks ahead. Everything is arranged for you, and nothing is done for show.",
      fa: "هتل‌های کوچک و عالی، راهنما و خودروی اختصاصی، و میزهایی که هفته‌ها پیش رزرو شده‌اند. همه‌چیز برایتان هماهنگ شده و هیچ کاری فقط برای نمایش نیست.",
    },
    photoId: "style-luxury",
  },
]

/** The six parts of the world the shop sorts destinations into. */
export const regions: RegionRecord[] = [
  { id: "asia", name: { en: "Asia", fa: "آسیا" } },
  { id: "europe", name: { en: "Europe", fa: "اروپا" } },
  { id: "mena", name: { en: "Middle East & North Africa", fa: "خاورمیانه و شمال آفریقا" } },
  { id: "africa", name: { en: "Africa", fa: "آفریقا" } },
  { id: "americas", name: { en: "The Americas", fa: "آمریکای شمالی و جنوبی" } },
  { id: "oceania", name: { en: "Oceania", fa: "اقیانوسیه" } },
]
