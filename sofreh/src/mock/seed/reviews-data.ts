import type { ReviewTag } from "@/mock/types";

export type ReviewTemplate = { rating: 1 | 2 | 3 | 4 | 5; tags: ReviewTag[]; en: string; fa: string };

export const reviewTemplates: ReviewTemplate[] = [
  { rating: 5, tags: ["food"], en: "The joojeh was perfect: smoky, juicy, real saffron.", fa: "جوجه عالی بود؛ دودی، آبدار و با زعفران واقعی." },
  { rating: 5, tags: ["food", "value"], en: "Best koobideh in the city for the price.", fa: "با این قیمت، بهترین کوبیدهٔ شهر." },
  { rating: 5, tags: ["service"], en: "Our waiter remembered my allergy from last time. Lovely.", fa: "گارسون حساسیتم را از دفعهٔ قبل یادش بود. عالی." },
  { rating: 5, tags: ["ambience"], en: "The terrace at sunset is something else.", fa: "تراس هنگام غروب حال‌وهوای دیگری دارد." },
  { rating: 5, tags: ["food", "speed"], en: "Burgers came out fast and hot. Smash burger is a must.", fa: "برگرها سریع و داغ رسیدند. دبل اسمش را حتماً امتحان کنید." },
  { rating: 5, tags: ["food"], en: "Tahdig crunch was spot on. We'll be back.", fa: "ته‌دیگ دقیقاً همان‌طور که باید ترد بود. باز می‌آییم." },
  { rating: 5, tags: ["service", "ambience"], en: "Celebrated a birthday here; they made it special.", fa: "تولد را این‌جا جشن گرفتیم؛ حسابی خاطره‌انگیزش کردند." },
  { rating: 5, tags: ["food"], en: "Lava cake + saffron ice cream = perfect ending.", fa: "کیک آتشفشانی و بستنی زعفرانی؛ پایان بی‌نقص." },
  { rating: 5, tags: ["value"], en: "Lunch bowl deal is honestly great value.", fa: "منوی ناهار بول واقعاً به‌صرفه است." },
  { rating: 5, tags: ["food", "service"], en: "Pizza was blistered and light. Staff were warm.", fa: "پیتزا خمیری سبک و برشته داشت. کارکنان خیلی گرم بودند." },
  { rating: 4, tags: ["food"], en: "Great kebab, rice could have been a bit hotter.", fa: "کباب عالی بود، برنج می‌توانست کمی داغ‌تر باشد." },
  { rating: 4, tags: ["speed"], en: "Busy Friday so a short wait, but worth it.", fa: "جمعه شلوغ بود و کمی منتظر ماندیم، اما ارزشش را داشت." },
  { rating: 4, tags: ["ambience"], en: "Nice room, a little loud near the bar.", fa: "فضای قشنگی دارد، نزدیک بار کمی شلوغ است." },
  { rating: 4, tags: ["food", "value"], en: "Truffle fries are addictive. Portions are generous.", fa: "سیب‌زمینی ترافل اعتیادآور است. حجم غذا سخاوتمندانه است." },
  { rating: 4, tags: ["service"], en: "Friendly team; dessert took a while.", fa: "تیم مهربانی دارند؛ دسر کمی طول کشید." },
  { rating: 4, tags: ["food"], en: "Loved the Shirazi salad and doogh. Simple and right.", fa: "سالاد شیرازی و دوغ را دوست داشتم. ساده و درست." },
  { rating: 4, tags: ["speed", "food"], en: "Delivery arrived warm and well packed.", fa: "سفارش بیرون‌بر گرم و با بسته‌بندی خوب رسید." },
  { rating: 3, tags: ["speed"], en: "Food was good but we waited 30 minutes for mains.", fa: "غذا خوب بود اما ۳۰ دقیقه برای غذای اصلی منتظر ماندیم." },
  { rating: 3, tags: ["value"], en: "Tasty, though a bit pricey for lunch.", fa: "خوش‌طعم بود، ولی برای ناهار کمی گران است." },
  { rating: 3, tags: ["service"], en: "Had to ask twice for the bill.", fa: "دو بار برای صورت‌حساب درخواست دادیم." },
  { rating: 3, tags: ["food"], en: "Pasta was fine, nothing special. Kebabs are the star.", fa: "پاستا معمولی بود. ستارهٔ این‌جا کباب‌هاست." },
  { rating: 2, tags: ["speed", "service"], en: "Order came out wrong and took a long time to fix.", fa: "سفارش اشتباه آمد و درست کردنش خیلی طول کشید." },
  { rating: 2, tags: ["food"], en: "Burger was overcooked this time.", fa: "این بار برگر بیش از حد پخته بود." },
  { rating: 1, tags: ["speed", "service"], en: "Delivery was 50 minutes late and cold.", fa: "سفارش ۵۰ دقیقه دیر و سرد رسید." },
];

/** Canned replies the Reviews page offers, by tone. */
export const cannedReplies = [
  { id: "thanks", en: "Thank you so much — we're glad you enjoyed it and hope to see you again soon.", fa: "از لطف شما بسیار سپاسگزاریم؛ خوشحالیم که لذت بردید و امیدواریم به‌زودی دوباره ببینیمتان." },
  { id: "sorry-wait", en: "We're sorry about the wait. We've shared this with the kitchen team and are adding staff on busy nights.", fa: "بابت انتظار پوزش می‌خواهیم. موضوع را با تیم آشپزخانه در میان گذاشتیم و شب‌های شلوغ نیروی بیشتری می‌گذاریم." },
  { id: "sorry-food", en: "We're sorry the dish missed the mark. Please ask for the manager next time — it's on us.", fa: "متأسفیم که غذا مطابق انتظار نبود. دفعهٔ بعد سراغ مدیر را بگیرید؛ مهمان ما باشید." },
  { id: "invite", en: "Thanks for the feedback! Come back for Pizza Night — we'd love to change your mind.", fa: "سپاس از نظرتان! برای شب پیتزا دوباره بیایید؛ دوست داریم نظرتان را عوض کنیم." },
];
