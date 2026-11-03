import type { LocalizedText } from "@/lib/schemas/common"
import type { TravelStyle } from "@/lib/schemas/common"

/**
 * The eight /travel-styles pages' own words, by hand. One shape, because a reader learns it once, but each page says something only it could say and chooses its own evidence from the book (`module`): how hard a trek is, when a beach is dry, what two people pay. A chunk of its own, read only by these pages, so it isn't in the book. No figures in here: every number on those pages is computed.
 */
export type StyleModule = "ladder" | "guides" | "seasons" | "for-two" | "runs" | "ages" | "rest" | "rooms"

export type StyleEditorial = {
  lede: LocalizedText
  expect: { title: LocalizedText; body: LocalizedText }[]
  day: { when: LocalizedText; what: LocalizedText }[]
  forYou: LocalizedText[]
  notForYou: LocalizedText[]
  module: StyleModule
  moduleTitle: LocalizedText
  moduleLead: LocalizedText
  /** Whose reviews read truest here. */
  reviewers?: readonly ("solo" | "couple" | "family" | "friends")[]
  faqs: { q: LocalizedText; a: LocalizedText }[]
}

export const STYLE_EDITORIAL: Record<TravelStyle, StyleEditorial> = {
  adventure: {
    lede: {
      en: "Days measured in distance and height, with a guide who knows where the weather turns. You come home tired in the good way, with legs that remember the trail.",
      fa: "روزهایی که با مسافت و ارتفاع سنجیده می‌شوند، کنار راهنمایی که می‌داند هوا کجا برمی‌گردد. خسته برمی‌گردید، از آن خستگی‌های خوب، با پاهایی که مسیر را یادشان مانده.",
    },
    expect: [
      { title: { en: "Real walking", fa: "پیاده‌روی واقعی" }, body: { en: "Most days are on foot, on trails or rough ground. Each trip says how hard it is, so you can choose by what your knees say.", fa: "بیشتر روزها پیاده‌اید، روی مسیر یا زمین ناهموار. هر سفر می‌گوید چقدر سخت است تا بتوانید به حرف زانوهایتان گوش بدهید." } },
      { title: { en: "Weather decides", fa: "حرف آخر را هوا می‌زند" }, body: { en: "Mountains don't read itineraries. A guide may change the order of a day, or swap a pass for a valley, because that's the safe call.", fa: "کوه برنامهٔ سفر نمی‌خواند. راهنما ممکن است ترتیب یک روز را عوض کند یا به جای گردنه از دره برود، چون تصمیم امن همین است." } },
      { title: { en: "Small groups", fa: "گروه‌های کوچک" }, body: { en: "Fewer people move faster, wait less at the narrow bits, and leave less behind them.", fa: "آدم کمتر یعنی سریع‌تر راه می‌افتید، کمتر پشت گذرگاه‌های باریک می‌مانید و ردّ کمتری از خودتان جا می‌گذارید." } },
    ],
    day: [
      { when: { en: "Early", fa: "صبح زود" }, what: { en: "Boots on while the air is still cold, and a briefing on what the day holds.", fa: "هوا هنوز سرد است که پوتین‌ها را می‌پوشید و راهنما می‌گوید امروز چه در پیش دارید." } },
      { when: { en: "Morning", fa: "صبح" }, what: { en: "The climb, while your legs are fresh. The guide sets a pace the whole group can hold.", fa: "سربالایی، تا پاها تازه‌اند. راهنما ریتمی می‌گیرد که همهٔ گروه بتوانند نگهش دارند." } },
      { when: { en: "Midday", fa: "ظهر" }, what: { en: "Lunch somewhere with a view you earned, and a long enough stop to eat it sitting down.", fa: "ناهار جایی با منظره‌ای که برایش زحمت کشیده‌اید، و توقفی آن‌قدر بلند که بشود نشسته غذا خورد." } },
      { when: { en: "Evening", fa: "غروب" }, what: { en: "Boots off. A hot meal, tomorrow's map on the table, and an early night.", fa: "پوتین‌ها را درمی‌آورید. غذای گرم، نقشهٔ فردا روی میز و خوابی زودهنگام." } },
    ],
    forYou: [
      { en: "You'd rather be outside than in a museum.", fa: "بیرون بودن را به موزه ترجیح می‌دهید." },
      { en: "You walk or train regularly, and hills don't put you off.", fa: "مرتب پیاده‌روی یا ورزش می‌کنید و سربالایی شما را نمی‌ترساند." },
      { en: "A plain room is fine if the day was good.", fa: "اگر روز خوبی بوده، یک اتاق ساده هم برایتان کافی است." },
    ],
    notForYou: [
      { en: "You want a fixed schedule whatever the sky does.", fa: "برنامه‌ای ثابت می‌خواهید، هوا هر طور که بود." },
      { en: "Long days on your feet would spoil the trip for you.", fa: "روزهای طولانی سرِ پا بودن سفر را برایتان خراب می‌کند." },
    ],
    module: "ladder",
    moduleTitle: { en: "How hard is each one?", fa: "هر کدام چقدر سخت است؟" },
    moduleLead: { en: "Every adventure in the book, sorted by its activity level. Start where your legs are.", fa: "همهٔ سفرهای ماجراجویانه، به ترتیب سطح فعالیت. از همان‌جایی شروع کنید که پاهایتان هست." },
    faqs: [
      { q: { en: "How fit do I need to be?", fa: "چقدر باید آمادگی داشته باشم؟" }, a: { en: "It depends on the trip, which is why each one shows its activity level. If you're between two, ask a designer about that trip's hardest day before you book.", fa: "بستگی به سفر دارد و برای همین هر سفر سطح فعالیتش را نشان می‌دهد. اگر بین دو سطح مانده‌اید، پیش از رزرو از طراح سفر دربارهٔ سخت‌ترین روز همان سفر بپرسید." } },
      { q: { en: "What happens if the weather turns?", fa: "اگر هوا خراب شد چه می‌شود؟" }, a: { en: "The guide changes the plan. Safety comes first, so a route can move or shorten on the day, and the trip's page says what it normally covers.", fa: "راهنما برنامه را تغییر می‌دهد. ایمنی مقدم است، پس مسیر ممکن است همان روز عوض یا کوتاه شود. صفحهٔ هر سفر می‌گوید معمولاً چه چیزی در برنامه است." } },
      { q: { en: "Do I need my own gear?", fa: "باید وسایل خودم را داشته باشم؟" }, a: { en: "Bring boots you've already walked in. Each trip's page has a packing list under 'Know before you go'.", fa: "پوتینی بیاورید که قبلاً با آن راه رفته‌اید. صفحهٔ هر سفر زیر «پیش از رفتن بدانید» فهرست وسایل را دارد." } },
    ],
  },
  cultural: {
    lede: {
      en: "Cities read slowly, with someone who can tell you why the mosque faces that way and where the good bread is. The point isn't to see everything; it's to understand a little of what you saw.",
      fa: "شهرهایی که آرام خوانده می‌شوند، با کسی که می‌داند چرا مسجد رو به آن سمت است و نان خوب را کجا می‌شود پیدا کرد. قرار نیست همه‌چیز را ببینید؛ قرار است کمی از چیزی که دیدید را بفهمید.",
    },
    expect: [
      { title: { en: "A guide who reads the place", fa: "راهنمایی که شهر را می‌خواند" }, body: { en: "History from someone who lives near it, in a language you share. You can see each guide's languages on the trip's page.", fa: "تاریخ را از زبان کسی می‌شنوید که کنار آن زندگی می‌کند، به زبانی که هر دو می‌فهمید. زبان‌های راهنما در صفحهٔ هر سفر آمده است." } },
      { title: { en: "Time at the table", fa: "وقت برای سر سفره نشستن" }, body: { en: "Food is part of the reading, so meals aren't squeezed in between sights.", fa: "غذا هم بخشی از این خواندن است، برای همین وعده‌ها را لای دیدنی‌ها نمی‌چپانیم." } },
      { title: { en: "Doors, not just façades", fa: "درهای باز، نه فقط نما" }, body: { en: "A workshop, a courtyard, a home kitchen: places you'd walk past on your own.", fa: "یک کارگاه، یک حیاط، یک آشپزخانهٔ خانگی: جاهایی که تنها که باشید از کنارشان رد می‌شوید." } },
    ],
    day: [
      { when: { en: "Morning", fa: "صبح" }, what: { en: "The big site, before the crowds and the heat, with the guide telling you what to look at.", fa: "مهم‌ترین بنا، پیش از شلوغی و گرما، با راهنمایی که می‌گوید به چه نگاه کنید." } },
      { when: { en: "Midday", fa: "ظهر" }, what: { en: "A long lunch, somewhere the guide eats when not working.", fa: "ناهاری طولانی، جایی که راهنما وقت‌های خودش غذا می‌خورد." } },
      { when: { en: "Afternoon", fa: "بعدازظهر" }, what: { en: "A smaller place: a bazaar lane, a craftsman, or your own wandering with a marked map.", fa: "جایی کوچک‌تر: راسته‌ای از بازار، یک استادکار، یا گشتی به میل خودتان با نقشه‌ای علامت‌خورده." } },
      { when: { en: "Evening", fa: "شب" }, what: { en: "Yours. Most people end up back at the place they found that afternoon.", fa: "مال خودتان است. بیشتر آدم‌ها آخرش برمی‌گردند به همان جایی که بعدازظهر پیدا کرده بودند." } },
    ],
    forYou: [
      { en: "You read the sign before you look at the painting.", fa: "پیش از نگاه کردن به تابلو، توضیحش را می‌خوانید." },
      { en: "A meal can be the best part of your day.", fa: "ممکن است یک غذا بهترین بخش روزتان باشد." },
      { en: "You're happy to stay three nights in one city.", fa: "از سه شب ماندن در یک شهر خوشحال می‌شوید." },
    ],
    notForYou: [
      { en: "You want a new country every other day.", fa: "می‌خواهید یک روز در میان کشور عوض کنید." },
      { en: "Old buildings all start to look the same to you.", fa: "بناهای قدیمی برایتان کم‌کم شبیه هم می‌شوند." },
    ],
    module: "guides",
    moduleTitle: { en: "Who you'd be walking with", fa: "با چه کسی راه می‌روید" },
    moduleLead: { en: "A trip like this is only as good as its guide. These are the ones in our book who lead on history and food.", fa: "چنین سفری به خوبی راهنمایش است. این‌ها راهنماهایی هستند که در دفتر ما تاریخ و غذا تخصصشان است." },
    faqs: [
      { q: { en: "Is it all museums?", fa: "همه‌اش موزه است؟" }, a: { en: "No. Most days hold one big site and then smaller things: a market, a workshop, a long meal. The day-by-day on each trip's page shows the balance.", fa: "نه. بیشتر روزها یک بنای بزرگ دارند و بعد چیزهای کوچک‌تر: بازار، کارگاه، یک غذای طولانی. برنامهٔ روزبه‌روز هر سفر این توازن را نشان می‌دهد." } },
      { q: { en: "How much walking is there?", fa: "چقدر پیاده‌روی دارد؟" }, a: { en: "City walking, mostly on old streets, which are harder on the feet than they look. Each trip shows its activity level.", fa: "پیاده‌روی شهری، بیشتر در کوچه‌های قدیمی که از آنچه به نظر می‌آید پا را خسته‌تر می‌کند. سطح فعالیت هر سفر مشخص است." } },
      { q: { en: "Are there dress rules at religious sites?", fa: "در اماکن مذهبی پوشش خاصی لازم است؟" }, a: { en: "Often, yes, and they differ by place. Your guide tells you the day before, and the trip's page lists local customs.", fa: "بیشتر وقت‌ها بله، و در هر جا فرق دارد. راهنما از روز قبل می‌گوید و صفحهٔ هر سفر آداب محلی را هم فهرست کرده است." } },
    ],
  },
  beach: {
    lede: {
      en: "A beach trip is won or lost on the month you go, so this page starts there. After that the plan is simple: warm water, a shaded table, and nobody asking you to be anywhere at nine.",
      fa: "سفر ساحلی را ماهی که می‌روید می‌سازد یا خراب می‌کند، برای همین این صفحه از همان‌جا شروع می‌شود. بعدش برنامه ساده است: آب گرم، میزی در سایه، و هیچ‌کس که بخواهد ساعت نه جایی باشید.",
    },
    expect: [
      { title: { en: "Fewer moves", fa: "جابه‌جایی کمتر" }, body: { en: "You unpack once or twice, not every morning. Transfers are short, and the days are yours.", fa: "یکی دو بار چمدان باز می‌کنید، نه هر صبح. جابه‌جایی‌ها کوتاه است و روزها مال خودتان." } },
      { title: { en: "Something to do if you want it", fa: "اگر خواستید، کاری هم هست" }, body: { en: "A reef, a boat, an old town nearby. Optional, and priced on the trip's page.", fa: "مرجان، قایق، شهری قدیمی همان نزدیکی. اختیاری است و قیمتش در صفحهٔ سفر آمده." } },
      { title: { en: "The right season", fa: "فصل درست" }, body: { en: "We run these trips when the weather is on your side. The calendar below shows it place by place.", fa: "این سفرها را وقتی برگزار می‌کنیم که هوا با شماست. جدول پایین، جا به جا نشانش می‌دهد." } },
    ],
    day: [
      { when: { en: "Late", fa: "دیر" }, what: { en: "Breakfast whenever you wake up, which is the entire point.", fa: "صبحانه هر وقت بیدار شدید، و اصل قضیه همین است." } },
      { when: { en: "Midday", fa: "ظهر" }, what: { en: "The water, while it's clear and the wind is down.", fa: "آب، تا زلال است و باد نیفتاده." } },
      { when: { en: "Afternoon", fa: "بعدازظهر" }, what: { en: "Shade, a book, and perhaps the one outing you felt like.", fa: "سایه، یک کتاب، و شاید همان یک گردشی که دلتان خواسته." } },
      { when: { en: "Sunset", fa: "غروب" }, what: { en: "Grilled fish at a table with your feet in the sand.", fa: "ماهی کبابی سر میزی که پاهایتان توی شن است." } },
    ],
    forYou: [
      { en: "Your best holidays had no alarm clock.", fa: "بهترین تعطیلاتتان بدون زنگ ساعت گذشته." },
      { en: "You want to swim every day, not just once.", fa: "می‌خواهید هر روز شنا کنید، نه فقط یک بار." },
      { en: "You'd like to see one old town, and then stop.", fa: "دوست دارید یک شهر قدیمی ببینید و بعد بس کنید." },
    ],
    notForYou: [
      { en: "Three days without a plan makes you restless.", fa: "سه روز بی‌برنامه بودن کلافه‌تان می‌کند." },
      { en: "You want nightlife until morning.", fa: "شب‌زنده‌داری تا صبح می‌خواهید." },
    ],
    module: "seasons",
    moduleTitle: { en: "When each beach is at its best", fa: "هر ساحل چه ماهی بهترین حالش است" },
    moduleLead: { en: "Each place's best months, from the book. A dark month is one we'd choose; the others aren't closed, just less sure.", fa: "بهترین ماه‌های هر جا، از دفتر ما. ماه پررنگ همان است که ما انتخاب می‌کنیم؛ بقیه تعطیل نیستند، فقط کمتر مطمئن‌اند." },
    faqs: [
      { q: { en: "When is the best time to go?", fa: "بهترین زمان رفتن کی است؟" }, a: { en: "It's different on every coast, and the Indian Ocean's dry season is the reverse of the Mediterranean's summer. The calendar on this page has each place.", fa: "هر ساحل حساب خودش را دارد و فصل خشک اقیانوس هند با تابستان مدیترانه یکی نیست. جدول همین صفحه هر جا را جدا نشان می‌دهد." } },
      { q: { en: "Can we add snorkelling or diving?", fa: "می‌شود غواصی یا اسنورکل هم اضافه کرد؟" }, a: { en: "Where a trip offers it, it's listed as an optional extra with its price, and you add it on the trip's page.", fa: "هر سفری که این امکان را داشته باشد، آن را با قیمتش جزو گزینه‌های اختیاری آورده و همان‌جا می‌توانید اضافه‌اش کنید." } },
      { q: { en: "Is it suitable for children?", fa: "برای بچه‌ها مناسب است؟" }, a: { en: "Many are, and each trip states its minimum age. For a trip built around children, look at the Family style.", fa: "خیلی‌هایشان بله، و حداقل سن هر سفر مشخص است. اگر سفری می‌خواهید که دور بچه‌ها چیده شده، سبک «خانوادگی» را ببینید." } },
    ],
  },
  honeymoon: {
    lede: {
      en: "Two people, no group to keep up with, and someone else dealing with the bags. These trips leave the mornings empty on purpose: you've done enough organising for one year.",
      fa: "دو نفر، بی‌آنکه لازم باشد به گروهی برسید، و کسی که چمدان‌ها را به عهده می‌گیرد. صبح‌های این سفرها را عمداً خالی گذاشته‌ایم: برای یک سال به اندازهٔ کافی کار برنامه‌ریزی کرده‌اید.",
    },
    expect: [
      { title: { en: "A slower clock", fa: "ساعتی کندتر" }, body: { en: "Later starts, fewer hotels, and a free afternoon most days.", fa: "شروع دیرتر، هتل کمتر، و بیشتر روزها یک بعدازظهر آزاد." } },
      { title: { en: "A room worth staying in", fa: "اتاقی که بشود در آن ماند" }, body: { en: "You'll spend more time in it than on most trips, so we choose it with that in mind. Each trip shows where you'd sleep, night by night.", fa: "بیشتر از سفرهای دیگر در آن می‌مانید، پس با همین فکر انتخابش می‌کنیم. هر سفر نشان می‌دهد هر شب کجا می‌خوابید." } },
      { title: { en: "One thing you'll remember", fa: "یک چیز که یادتان بماند" }, body: { en: "A boat at sunset, or a dinner on a roof. One per trip, not one per day.", fa: "قایقی در غروب یا شامی روی پشت‌بام. در هر سفر یکی، نه هر روز یکی." } },
    ],
    day: [
      { when: { en: "Mid-morning", fa: "نزدیک ظهر" }, what: { en: "Breakfast on the terrace, because nothing starts until you do.", fa: "صبحانه روی تراس، چون تا شما نیایید چیزی شروع نمی‌شود." } },
      { when: { en: "Afternoon", fa: "بعدازظهر" }, what: { en: "One outing with a guide of your own, at your own speed.", fa: "یک گردش با راهنمای خودتان، با سرعت خودتان." } },
      { when: { en: "Golden hour", fa: "نزدیک غروب" }, what: { en: "Somewhere high or on the water. Your photographs from this hour will be the ones you keep.", fa: "جایی بلند یا روی آب. عکس‌هایی که نگه می‌دارید از همین ساعت است." } },
      { when: { en: "Night", fa: "شب" }, what: { en: "A table for two that someone else booked.", fa: "میزی دونفره که کس دیگری رزرو کرده." } },
    ],
    forYou: [
      { en: "You'd like to be looked after for once.", fa: "دلتان می‌خواهد یک بار هم که شده کسی به کارهایتان برسد." },
      { en: "You want some of the trip to be just the two of you.", fa: "می‌خواهید بخشی از سفر فقط دونفره باشد." },
      { en: "A good view matters more than a long list of sights.", fa: "یک منظرهٔ خوب برایتان از فهرست بلند دیدنی‌ها مهم‌تر است." },
    ],
    notForYou: [
      { en: "You'd rather be meeting people in a group.", fa: "ترجیح می‌دهید در یک گروه با آدم‌ها آشنا شوید." },
      { en: "You want to see the whole country in a week.", fa: "می‌خواهید در یک هفته کل کشور را ببینید." },
    ],
    module: "for-two",
    moduleTitle: { en: "What it costs for two", fa: "برای دو نفر چقدر می‌شود" },
    moduleLead: { en: "The whole price for two people sharing a room on each trip's next open date, with taxes and fees, from the same sum the booking widget does.", fa: "کل هزینه برای دو نفر در یک اتاق، در نزدیک‌ترین تاریخ باز هر سفر، با مالیات و عوارض، با همان حسابی که فرم رزرو می‌کند." },
    reviewers: ["couple"],
    faqs: [
      { q: { en: "Do you need to know we're on a honeymoon?", fa: "لازم است بدانید ماه عسل هستیم؟" }, a: { en: "Tell your designer when you book, or in the notes of a custom request. They'll know what can be done at each stay.", fa: "موقع رزرو به طراح سفرتان بگویید یا در یادداشت درخواست سفر سفارشی بنویسید. او می‌داند در هر اقامتگاه چه کاری می‌شود کرد." } },
      { q: { en: "Can we change the dates or the route?", fa: "می‌شود تاریخ یا مسیر را عوض کرد؟" }, a: { en: "These departures run on set dates. For your own dates or route, send a custom request: a designer builds it around you.", fa: "این سفرها تاریخ مشخص دارند. برای تاریخ یا مسیر دلخواه، درخواست سفر سفارشی بفرستید تا طراح سفر آن را برایتان بچیند." } },
      { q: { en: "Is there a big gap between room types?", fa: "فرق نوع اتاق‌ها زیاد است؟" }, a: { en: "Each trip's page shows what's included and what an upgrade adds to the price, before you pay anything.", fa: "صفحهٔ هر سفر پیش از هر پرداختی نشان می‌دهد چه چیزی در قیمت هست و ارتقا چقدر به آن اضافه می‌کند." } },
    ],
  },
  wildlife: {
    lede: {
      en: "Animals don't keep to a schedule, and neither do these trips, within reason. You get up in the dark, you wait, and then for ten minutes nobody in the vehicle says a word.",
      fa: "حیوان‌ها برنامهٔ ما را نمی‌خوانند، این سفرها هم تا حدی همین‌طورند. در تاریکی بیدار می‌شوید، صبر می‌کنید، و بعد ده دقیقه‌ای هیچ‌کس توی ماشین حرفی نمی‌زند.",
    },
    expect: [
      { title: { en: "Early starts", fa: "شروع زود" }, body: { en: "The first and last light are when animals move, so that's when you're out. The middle of the day is for sleeping.", fa: "حیوان‌ها اول و آخر روز راه می‌افتند، پس شما هم همان موقع بیرونید. وسط روز برای خوابیدن است." } },
      { title: { en: "A guide who can read tracks", fa: "راهنمایی که رد پا می‌خواند" }, body: { en: "Half of the sightings are knowing where to wait. Our wildlife guides do this for a living.", fa: "نیمی از دیدن حیوان‌ها دانستن این است که کجا باید منتظر ماند. راهنماهای ما کارشان همین است." } },
      { title: { en: "No promises", fa: "قول نمی‌دهیم" }, body: { en: "We can't guarantee an animal, and nobody honest can. We go where and when the chances are best.", fa: "دیدن هیچ حیوانی را تضمین نمی‌کنیم و هیچ آدم صادقی هم نمی‌تواند. جایی و زمانی می‌رویم که احتمالش بیشتر است." } },
    ],
    day: [
      { when: { en: "Before dawn", fa: "پیش از سحر" }, what: { en: "Coffee in the dark, and out while it's still cool.", fa: "قهوه در تاریکی، و بیرون رفتن تا هوا هنوز خنک است." } },
      { when: { en: "Morning", fa: "صبح" }, what: { en: "The first drive or walk. A long, quiet look at whatever's there.", fa: "اولین گشت با ماشین یا پیاده. نگاهی طولانی و بی‌صدا به هر چه هست." } },
      { when: { en: "Midday", fa: "ظهر" }, what: { en: "Back to camp. Everything with sense is resting, you included.", fa: "برگشت به کمپ. هر موجود عاقلی دارد استراحت می‌کند، شما هم." } },
      { when: { en: "Dusk", fa: "غروب" }, what: { en: "Out again as the heat goes, and home with the sounds starting.", fa: "دوباره بیرون وقتی گرما می‌رود، و برگشت با شروع صداها." } },
    ],
    forYou: [
      { en: "You'll happily wait an hour for ten good minutes.", fa: "با خوشحالی یک ساعت برای ده دقیقهٔ خوب منتظر می‌مانید." },
      { en: "Getting up at five doesn't sound like a punishment.", fa: "ساعت پنج بیدار شدن برایتان تنبیه نیست." },
      { en: "You've brought the long lens, or wish you had.", fa: "لنز بلندتان را آورده‌اید، یا کاش آورده بودید." },
    ],
    notForYou: [
      { en: "You need to be sure of seeing a particular animal.", fa: "باید مطمئن باشید حیوان خاصی را می‌بینید." },
      { en: "Long hours in a vehicle wear you out.", fa: "ساعت‌ها در ماشین بودن خسته‌تان می‌کند." },
    ],
    module: "runs",
    moduleTitle: { en: "Which months each trip runs", fa: "هر سفر چه ماه‌هایی برگزار می‌شود" },
    moduleLead: { en: "A wildlife trip follows its animals, so it only runs in some months. These are the book's departures, tour by tour.", fa: "سفر حیات‌وحش پی حیوان‌هایش می‌رود، پس فقط بعضی ماه‌ها برگزار می‌شود. این جدول از روی تاریخ‌های خود دفتر است، سفر به سفر." },
    faqs: [
      { q: { en: "Will we definitely see the big animals?", fa: "حتماً حیوان‌های بزرگ را می‌بینیم؟" }, a: { en: "We can't promise it. We go in the months with the best odds, with guides who know the ground, and most travelers come back with stories.", fa: "نمی‌توانیم قول بدهیم. در ماه‌هایی می‌رویم که احتمال بیشتر است، با راهنماهایی که منطقه را می‌شناسند. بیشتر مسافرها با کلی داستان برمی‌گردند." } },
      { q: { en: "Are children allowed?", fa: "بچه‌ها هم می‌توانند بیایند؟" }, a: { en: "It depends on the trip and sometimes on the camp. Each trip's page shows its minimum age.", fa: "بستگی به سفر و گاهی به کمپ دارد. حداقل سن هر سفر در صفحه‌اش آمده است." } },
      { q: { en: "What should I wear?", fa: "چه بپوشم؟" }, a: { en: "Dull colours and layers: mornings are colder than you'd think. Each trip's page has a packing list.", fa: "رنگ‌های خنثی و لباس لایه‌لایه: صبح‌ها از آنچه فکر می‌کنید سردتر است. فهرست وسایل در صفحهٔ هر سفر هست." } },
    ],
  },
  family: {
    lede: {
      en: "A family trip works when the children have something to do and the adults aren't refereeing. So these keep the drives short, the mornings active and the afternoons open, with a guide who has met a seven-year-old before.",
      fa: "سفر خانوادگی وقتی جواب می‌دهد که بچه‌ها سرگرم باشند و بزرگ‌ترها داور نباشند. برای همین مسیرها کوتاه است، صبح‌ها پرتحرک و بعدازظهرها آزاد، با راهنمایی که قبلاً با بچهٔ هفت‌ساله سر و کار داشته.",
    },
    expect: [
      { title: { en: "Short hops", fa: "مسیرهای کوتاه" }, body: { en: "Fewer hours in vehicles, and stops planned around the people who'll ask if we're there yet.", fa: "ساعت‌های کمتر توی ماشین، و توقف‌هایی که برای همان‌هایی برنامه‌ریزی شده که مدام می‌پرسند کی می‌رسیم." } },
      { title: { en: "Rooms that fit", fa: "اتاق‌هایی که جا می‌شوید" }, body: { en: "Tell us who's coming when you book, and the party is priced and placed by the rules on the booking widget, before you pay.", fa: "موقع رزرو بگویید چند نفرید. هزینه و چیدمان اتاق با قواعد همان فرم رزرو، پیش از پرداخت معلوم می‌شود." } },
      { title: { en: "Something for each age", fa: "برای هر سنی چیزی هست" }, body: { en: "A boat, an animal, a thing to climb. Each trip states its youngest age, and it's in the table below.", fa: "قایق، حیوان، جایی برای بالا رفتن. حداقل سن هر سفر مشخص است و در جدول پایین هم آمده." } },
    ],
    day: [
      { when: { en: "Morning", fa: "صبح" }, what: { en: "The one big thing, while everybody's still in a good mood.", fa: "کار اصلی روز، تا هنوز همه سرحال‌اند." } },
      { when: { en: "Lunch", fa: "ناهار" }, what: { en: "Somewhere nobody minds a noisy table, with something on the menu they'll eat.", fa: "جایی که کسی از میز پرسروصدا ناراحت نمی‌شود و غذایی دارد که بچه‌ها هم بخورند." } },
      { when: { en: "Afternoon", fa: "بعدازظهر" }, what: { en: "A pool, a beach or a park. Free time is on the plan, not left over.", fa: "استخر، ساحل یا پارک. وقت آزاد جزو برنامه است، نه چیزی که ته روز مانده." } },
      { when: { en: "Early evening", fa: "سر شب" }, what: { en: "Dinner at a sensible hour, and bed for someone.", fa: "شام در ساعتی معقول، و خواب برای بعضی‌ها." } },
    ],
    forYou: [
      { en: "You've tried a normal tour with children, once.", fa: "یک بار با بچه‌ها یک تور معمولی رفته‌اید." },
      { en: "You want the children to remember it, and you to enjoy it.", fa: "می‌خواهید بچه‌ها یادشان بماند و خودتان هم لذت ببرید." },
      { en: "Grandparents may be coming too.", fa: "شاید پدربزرگ و مادربزرگ هم بیایند." },
    ],
    notForYou: [
      { en: "You want a child-free holiday with some children in it.", fa: "تعطیلاتی بی‌بچه می‌خواهید که اتفاقاً چند تا بچه هم در آن هست." },
      { en: "Your teenagers would rather trek: try Adventure.", fa: "نوجوان‌هایتان کوهنوردی را ترجیح می‌دهند: سبک «ماجراجویی» را ببینید." },
    ],
    module: "ages",
    moduleTitle: { en: "Which trip for which age", fa: "کدام سفر برای چه سنی" },
    moduleLead: { en: "The youngest age each family trip takes, its activity level and its length. Children to 11 pay 75% of the adult price and infants under 2 pay 10%.", fa: "حداقل سن هر سفر خانوادگی، سطح فعالیت و طول آن. بچه‌ها تا ۱۱ سال ۷۵٪ قیمت بزرگ‌سال و نوزادان زیر ۲ سال ۱۰٪ می‌پردازند." },
    reviewers: ["family"],
    faqs: [
      { q: { en: "How are children priced?", fa: "قیمت بچه‌ها چطور حساب می‌شود؟" }, a: { en: "Children to 11 pay 75% of the adult price and infants under 2 pay 10%. The booking widget shows the exact sum for your party.", fa: "بچه‌ها تا ۱۱ سال ۷۵٪ قیمت بزرگ‌سال و نوزادان زیر ۲ سال ۱۰٪ می‌پردازند. فرم رزرو مبلغ دقیق را برای شما حساب می‌کند." } },
      { q: { en: "What if a child gets ill or tired?", fa: "اگر بچه مریض یا خسته شد چه؟" }, a: { en: "Tell your guide: a day can be shortened or skipped, and our desk can help with the rest. Travel insurance is offered as an extra on each trip.", fa: "به راهنما بگویید: می‌شود یک روز را کوتاه یا رها کرد و بقیه‌اش را با پشتیبانی ما حل می‌کنید. بیمهٔ مسافرتی روی هر سفر به عنوان گزینهٔ اضافه هست." } },
      { q: { en: "Can we have connecting rooms?", fa: "اتاق‌های کنار هم می‌شود گرفت؟" }, a: { en: "Ask for it in your booking or custom request. It depends on the stay, so a designer confirms it rather than promising it here.", fa: "در رزرو یا درخواست سفر سفارشی بنویسید. بستگی به اقامتگاه دارد، پس طراح سفر تأییدش می‌کند و این‌جا قولی نمی‌دهیم." } },
    ],
  },
  wellness: {
    lede: {
      en: "Not a retreat with a timetable and a green drink. These are trips with fewer places in them, more sleep, and enough water, stone and steam that by the third day you've stopped checking your phone.",
      fa: "نه خلوتگاهی با جدول زمانی و نوشیدنی سبز. سفرهایی‌اند با جاهای کمتر، خواب بیشتر و آن‌قدر آب و سنگ و بخار که روز سوم دیگر گوشی‌تان را نگاه نمی‌کنید.",
    },
    expect: [
      { title: { en: "A place that does this well", fa: "جایی که این کار را بلد است" }, body: { en: "A hammam in Istanbul, hot springs, a Balinese bath: rituals that were around long before the word 'wellness'.", fa: "حمامی در استانبول، چشمهٔ آب گرم، حمام بالیایی: آیین‌هایی که خیلی پیش از کلمهٔ «ولنس» بوده‌اند." } },
      { title: { en: "Slow walks", fa: "پیاده‌روی‌های آرام" }, body: { en: "Moving, not training. The activity levels on these trips are on the gentle side, and each page says which.", fa: "حرکت است، نه تمرین. سطح فعالیت این سفرها ملایم است و صفحهٔ هر سفر می‌گوید چقدر." } },
      { title: { en: "Early nights", fa: "شب‌های زود" }, body: { en: "Nothing on the plan needs you after dinner, and nothing needs you before nine.", fa: "بعد از شام برنامه‌ای با شما کار ندارد و پیش از نه صبح هم همین‌طور." } },
    ],
    day: [
      { when: { en: "Morning", fa: "صبح" }, what: { en: "A slow start, some gentle movement if you feel like it, and a real breakfast.", fa: "شروعی آرام، کمی حرکت نرم اگر دلتان خواست، و یک صبحانهٔ درست‌وحسابی." } },
      { when: { en: "Midday", fa: "ظهر" }, what: { en: "A walk through somewhere green or old, without a list to get through.", fa: "قدم زدن در جایی سبز یا قدیمی، بی‌آنکه فهرستی برای تمام کردن باشد." } },
      { when: { en: "Afternoon", fa: "بعدازظهر" }, what: { en: "The bath, the spa or the spring. It takes longer than you'd plan yourself.", fa: "حمام، اسپا یا چشمه. بیشتر از آنچه خودتان برنامه می‌ریزید طول می‌کشد." } },
      { when: { en: "Evening", fa: "شب" }, what: { en: "Dinner early and asleep by ten, which turns out to be the luxury.", fa: "شام زود و خواب تا ده شب، که معلوم می‌شود همان تجمل اصلی است." } },
    ],
    forYou: [
      { en: "You came back from your last holiday more tired than you left.", fa: "از سفر قبلی خسته‌تر از قبلش برگشتید." },
      { en: "A morning with nothing in it sounds good.", fa: "یک صبح خالی از برنامه به نظرتان خوب می‌آید." },
      { en: "You're curious about old bathing traditions.", fa: "به آیین‌های قدیمی حمام کنجکاوید." },
    ],
    notForYou: [
      { en: "You're after a medical programme: these aren't one.", fa: "دنبال برنامهٔ درمانی هستید: این‌ها چنین چیزی نیستند." },
      { en: "You want to come home having seen everything.", fa: "می‌خواهید همه‌چیز را دیده برگردید." },
    ],
    module: "rest",
    moduleTitle: { en: "Where you'd rest", fa: "کجا استراحت می‌کنید" },
    moduleLead: { en: "The stays in our book with a spa or a hot spring, on the way of these trips.", fa: "اقامتگاه‌هایی در دفتر ما که اسپا یا چشمهٔ آب گرم دارند، در مسیر همین سفرها." },
    faqs: [
      { q: { en: "Is this a medical or therapy programme?", fa: "این برنامهٔ درمانی است؟" }, a: { en: "No. These are holidays with a slow pace and good baths, not treatment. If you have a condition, ask your doctor first.", fa: "نه. این‌ها تعطیلاتی با ریتم آرام و حمام‌های خوب‌اند، نه درمان. اگر بیماری خاصی دارید، اول از پزشکتان بپرسید." } },
      { q: { en: "Do I have to do the yoga?", fa: "حتماً باید یوگا کنم؟" }, a: { en: "No, and nobody will ask why. Anything on these trips that isn't a transfer can be skipped.", fa: "نه، و کسی هم نمی‌پرسد چرا. هر چیزی در این سفرها که جابه‌جایی نباشد، می‌شود از آن گذشت." } },
      { q: { en: "Is it for solo travelers?", fa: "برای کسانی که تنها سفر می‌کنند هم مناسب است؟" }, a: { en: "Very much. A room for one pays a single supplement, and the booking widget shows exactly how much.", fa: "خیلی زیاد. اتاق یک‌نفره هزینهٔ اضافه دارد و فرم رزرو دقیقاً نشان می‌دهد چقدر." } },
    ],
  },
  luxury: {
    lede: {
      en: "Luxury here means the hard parts are someone else's problem: the best table, the room at the end with the view, and a person who has already thought about tomorrow. It doesn't mean gold taps, though a few of these have those too.",
      fa: "تجمل این‌جا یعنی کارهای سخت با کس دیگری است: بهترین میز، اتاق ته راهرو که منظره دارد، و آدمی که از قبل به فردا فکر کرده. به معنی شیرآلات طلایی نیست، هرچند بعضی‌هایشان آن را هم دارند.",
    },
    expect: [
      { title: { en: "Rooms chosen one by one", fa: "اتاق‌هایی که یکی‌یکی انتخاب شده‌اند" }, body: { en: "Each trip shows where you sleep each night, so you can look before you pay.", fa: "هر سفر نشان می‌دهد هر شب کجا می‌خوابید تا پیش از پرداخت نگاه کنید." } },
      { title: { en: "Nothing to carry", fa: "چیزی برای حمل کردن نیست" }, body: { en: "Transfers are arranged, bags are moved, and tables are booked before you think of it.", fa: "جابه‌جایی‌ها هماهنگ است، چمدان‌ها می‌رسند و میزها پیش از آنکه به فکرتان برسد رزرو شده‌اند." } },
      { title: { en: "Someone to call", fa: "کسی که بشود به او زنگ زد" }, body: { en: "A coordinator knows your trip by name, and our desk is there day and night.", fa: "هماهنگ‌کننده‌ای که سفرتان را به اسم می‌شناسد، و پشتیبانی ما شبانه‌روز هست." } },
    ],
    day: [
      { when: { en: "Morning", fa: "صبح" }, what: { en: "Whenever you like. The car waits for you, not the other way round.", fa: "هر وقت دلتان خواست. ماشین منتظر شماست، نه برعکس." } },
      { when: { en: "Midday", fa: "ظهر" }, what: { en: "A private visit, at the hour the place is quietest.", fa: "بازدیدی خصوصی، در ساعتی که آن‌جا از همیشه خلوت‌تر است." } },
      { when: { en: "Afternoon", fa: "بعدازظهر" }, what: { en: "The hotel, which on this trip is part of the point.", fa: "خود هتل، که در این سفر بخشی از ماجراست." } },
      { when: { en: "Evening", fa: "شب" }, what: { en: "The table you read about, already held in your name.", fa: "همان میزی که وصفش را خوانده‌اید، از قبل به نام شما نگه داشته شده." } },
    ],
    forYou: [
      { en: "Your time is the thing you're short of.", fa: "چیزی که کم دارید وقت است." },
      { en: "You notice a good room and you notice a bad one.", fa: "اتاق خوب را می‌فهمید، اتاق بد را هم." },
      { en: "You'd rather pay once and not think again.", fa: "ترجیح می‌دهید یک بار پول بدهید و دیگر فکرش را نکنید." },
    ],
    notForYou: [
      { en: "You'd sooner spend the difference on a longer trip.", fa: "ترجیح می‌دهید تفاوت قیمت را خرج سفر طولانی‌تری کنید." },
      { en: "Being looked after makes you uncomfortable.", fa: "اینکه کسی به کارهایتان برسد معذبتان می‌کند." },
    ],
    module: "rooms",
    moduleTitle: { en: "Where you'd sleep", fa: "کجا می‌خوابید" },
    moduleLead: { en: "A few of the stays on these trips, as the book has them. Each trip's page shows them night by night.", fa: "چند تا از اقامتگاه‌های این سفرها، همان‌طور که در دفتر ما آمده‌اند. صفحهٔ هر سفر آن‌ها را شب به شب نشان می‌دهد." },
    reviewers: ["couple", "friends"],
    faqs: [
      { q: { en: "What's in the price?", fa: "چه چیزهایی در قیمت هست؟" }, a: { en: "Each trip's page lists what's included and what isn't. Flights are only included where the page says so.", fa: "صفحهٔ هر سفر می‌گوید چه چیزی هست و چه چیزی نیست. پرواز فقط وقتی در قیمت است که همان صفحه گفته باشد." } },
      { q: { en: "Can it be made private?", fa: "می‌شود خصوصی برگزار شود؟" }, a: { en: "Some are private already, and the page says which. For your own party, send a custom request and a designer will price it.", fa: "بعضی‌ها همین حالا خصوصی‌اند و صفحه‌شان می‌گوید. برای گروه خودتان درخواست سفر سفارشی بفرستید تا طراح سفر قیمت بدهد." } },
      { q: { en: "How do cancellations work on these?", fa: "لغو این سفرها چطور است؟" }, a: { en: "The same tiers as every trip, shown with real dates on the trip's page once you pick a departure.", fa: "همان پله‌های همهٔ سفرها، که با انتخاب تاریخ، با تاریخ‌های واقعی در صفحهٔ سفر نشان داده می‌شود." } },
    ],
  },
}
