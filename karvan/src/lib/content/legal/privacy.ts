import type { LegalDoc } from "@/lib/content/types"

/** Two kinds of section, and the titles say which: "True of this demo" is what the code does today; "Sample policy" is what the fictional company would say about a real booking. */
export const privacyDoc: LegalDoc = {
  slug: "privacy",
  title: { en: "Privacy", fa: "حریم خصوصی" },
  lead: {
    en: "First, what this demo does with what you type: it keeps it in your own browser. Then a sample of what a company like this would say about a real booking.",
    fa: "اول اینکه این دمو با نوشته‌های شما چه می‌کند: در مرورگر خودتان نگهشان می‌دارد. بعد نمونه‌ای از آنچه چنین شرکتی دربارهٔ یک رزرو واقعی می‌نوشت.",
  },
  updatedDaysAgo: 18,
  sections: [
    {
      id: "sample-text",
      title: { en: "Whose words these are", fa: "این متن از کجا آمده" },
      blocks: [
        {
          type: "note",
          text: {
            en: "Karvan Journeys Ltd. is invented, and this policy was written for it, to show the template with a privacy page in place. Anyone using the template for real must have a lawyer write their own before taking a single booking.",
            fa: "شرکت سفرهای کاروان ساختگی است و این متن هم برای همین شرکت نوشته شده تا قالب را با صفحهٔ حریم خصوصی ببینید. هر کس این قالب را واقعاً به کار بگیرد، باید پیش از گرفتن اولین رزرو بدهد وکیل متن خودش را بنویسد.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "The page has two parts, and they aren't the same kind of thing. Sections headed True of this demo describe what the code does today. Sections headed Sample policy are what the company would say about a real booking, and none of that happens here.",
            fa: "این صفحه دو بخش دارد که از یک جنس نیستند. بخش‌هایی که عنوانشان با «در همین دمو» شروع می‌شود کاری را می‌گویند که کد همین امروز می‌کند. بخش‌هایی که با «سیاست نمونه» شروع می‌شوند حرف‌هایی است که این شرکت دربارهٔ یک رزرو واقعی می‌زد، و هیچ‌کدام اینجا اتفاق نمی‌افتد.",
          },
        },
      ],
    },
    {
      id: "demo-what-you-type",
      title: { en: "True of this demo: what you type stays with you", fa: "در همین دمو: نوشته‌هایتان پیش خودتان می‌ماند" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "This demo has no database on a server. The contact form, plan a trip, the partner application and the job application write only to your own browser, under the key karvan:demo-data. Nothing is sent anywhere, and nobody reads it.",
            fa: "این دمو پایگاه داده‌ای روی سرور ندارد. فرم تماس، برنامه‌ریزی سفر، درخواست همکاری و درخواست استخدام فقط در مرورگر خودتان نوشته می‌شوند، زیر کلید karvan:demo-data. چیزی به جایی فرستاده نمی‌شود و کسی آن را نمی‌خواند.",
          },
        },
        {
          type: "list",
          items: [
            {
              en: "The gift card you are composing stays in this tab until you reach checkout.",
              fa: "کارت هدیه‌ای که می‌نویسید در همین زبانه می‌ماند، تا وقتی به مرحلهٔ پرداخت برسید.",
            },
            {
              en: "The newsletter form and deal alerts send nothing, and no confirmation link goes out, whatever the form says afterwards. The newsletter keeps nothing either. Deal alerts and price alerts keep the address you typed on this device.",
              fa: "فرم خبرنامه و هشدار تخفیف چیزی نمی‌فرستند و لینک تأییدی هم نمی‌آید، حتی اگر فرم بعدش چیز دیگری بگوید. خبرنامه چیزی نگه هم نمی‌دارد. هشدار تخفیف و هشدار قیمت ایمیلی را که نوشته‌اید روی همین دستگاه نگه می‌دارند.",
            },
            {
              en: "Sign-in is a demo. No account data leaves your browser.",
              fa: "ورود به حساب نمایشی است و هیچ اطلاعاتی از حساب از مرورگرتان بیرون نمی‌رود.",
            },
            {
              en: "Payment pages are a demo. No card details are taken or sent, and no money moves, so please don't type real ones. What you type about your travelers stays in this tab until you confirm. A confirmed booking keeps each name, birth date and nationality in this browser, with a passport's last four digits and expiry and never its whole number, and a card's last four and brand at most.",
              fa: "صفحه‌های پرداخت هم نمایشی‌اند. اطلاعات کارت نه گرفته می‌شود و نه جایی می‌رود و پولی جابه‌جا نمی‌شود؛ پس لطفاً اطلاعات کارت واقعی‌تان را وارد نکنید. آنچه دربارهٔ مسافرانتان می‌نویسید تا وقتی رزرو را تأیید کنید در همین زبانه می‌ماند. رزرو تأییدشده نام، تاریخ تولد و ملیت هر نفر را در همین مرورگر نگه می‌دارد، با چهار رقم آخر و تاریخ انقضای گذرنامه و هرگز شمارهٔ کامل آن، و از کارت حداکثر چهار رقم آخر و نام برند را.",
            },
          ],
        },
        {
          type: "note",
          text: {
            en: "A real operator using this template would replace all of this with their own systems, and must describe in their own words how they handle people's data.",
            fa: "گرداننده‌ای که این قالب را واقعاً به کار بگیرد، همهٔ این‌ها را با سیستم خودش عوض می‌کند و باید خودش بنویسد با اطلاعات مردم چه می‌کند.",
          },
        },
      ],
    },
    {
      id: "demo-removing-it",
      title: { en: "True of this demo: how to remove it", fa: "در همین دمو: چطور پاکش کنید" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "What the forms wrote stays in your browser until you press Reset demo data in the Demo Navigator, or clear this site's data in your browser.",
            fa: "آنچه فرم‌ها نوشته‌اند در مرورگرتان می‌ماند تا وقتی در «راهنمای دمو» دکمهٔ «بازنشانی داده‌های دمو» را بزنید یا داده‌های این سایت را در مرورگر پاک کنید.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "Reset removes only what is under karvan:demo-data. A few things you typed are kept apart: the trip you are still planning, the address on an alert, your recent searches. Those stay until you clear the site's data. The cookie page lists every one.",
            fa: "بازنشانی فقط آنچه را زیر karvan:demo-data است پاک می‌کند. چند چیز دیگر که نوشته‌اید جدا نگه داشته می‌شود: سفری که هنوز برنامه‌ریزی‌اش می‌کنید، ایمیل روی هشدارها و جست‌وجوهای اخیر. این‌ها تا پاک کردن داده‌های سایت می‌مانند. صفحهٔ کوکی‌ها همه را فهرست کرده است.",
          },
        },
      ],
    },
    {
      id: "demo-outside-hosts",
      title: { en: "True of this demo: the one outside server", fa: "در همین دمو: تنها سرور بیرونی" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "The template calls one outside host: tiles.openfreemap.org, for map tiles and the map's style. Your browser makes that call when a live map opens, so that server sees your IP address, as any server you reach does. The map shows OpenStreetMap data.",
            fa: "قالب فقط با یک میزبان بیرونی کار دارد: tiles.openfreemap.org، برای کاشی‌ها و سبک نقشه. وقتی نقشهٔ زنده‌ای باز می‌شود، مرورگر شما این تماس را می‌گیرد و آن سرور نشانی IP شما را می‌بیند، مثل هر سروری که به آن وصل می‌شوید. داده‌های نقشه از OpenStreetMap است.",
          },
        },
        { type: "table", table: "third-parties" },
        {
          type: "paragraph",
          text: {
            en: "Photographs, fonts and avatars all come from the site itself, with no outside font service and no image network. There is no analytics script, advertising script or tracking pixel. Whoever hosts a copy of the site can see ordinary request details, as any web server can; the template itself keeps no record of visitors.",
            fa: "عکس‌ها، قلم‌ها و آواتارها همه از خود سایت می‌آیند؛ نه سرویس قلم بیرونی در کار است و نه شبکهٔ توزیع تصویر. اسکریپت آمار، اسکریپت تبلیغات و پیکسل ردیابی هم نداریم. کسی که نسخه‌ای از سایت را میزبانی می‌کند جزئیات معمول هر درخواست را می‌بیند، مثل هر سرور وب دیگری؛ خود قالب از بازدیدکننده‌ها چیزی ثبت نمی‌کند.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "Some links lead elsewhere, and they are followed only if you click them: WhatsApp, the social networks, the app stores, OpenStreetMap's search, and Wikimedia Commons for photo credits. Once you are there, that site's own rules apply.",
            fa: "بعضی پیوندها به بیرون می‌روند و فقط اگر رویشان بزنید باز می‌شوند: واتس‌اپ، شبکه‌های اجتماعی، فروشگاه‌های برنامه، جست‌وجوی OpenStreetMap و Wikimedia Commons برای منبع عکس‌ها. آنجا دیگر قواعد خود آن سایت‌ها برقرار است.",
          },
        },
      ],
    },
    {
      id: "sample-what-we-ask",
      title: { en: "Sample policy: what a real booking needs", fa: "سیاست نمونه: یک رزرو واقعی چه اطلاعاتی می‌خواهد" },
      blocks: [
        {
          type: "note",
          text: {
            en: "From here on, none of this happens on this site. It is what Karvan Journeys would say if it existed and took real bookings.",
            fa: "از اینجا به بعد هیچ‌کدام در این سایت اتفاق نمی‌افتد. این‌ها حرف‌هایی است که شرکت سفرهای کاروان، اگر وجود داشت و رزرو واقعی می‌گرفت، می‌زد.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "We ask only for what the trip needs.",
            fa: "فقط چیزی را می‌پرسیم که سفر لازم دارد.",
          },
        },
        {
          type: "list",
          items: [
            {
              en: "Each traveler's name exactly as in the passport, and passport details when a voucher or a visa letter needs them.",
              fa: "نام هر مسافر دقیقاً مثل گذرنامه، و مشخصات گذرنامه وقتی برای واچر یا نامهٔ ویزا لازم باشد.",
            },
            {
              en: "A way to reach you: an e-mail address and a phone number.",
              fa: "راهی برای رسیدن به شما: ایمیل و شمارهٔ تلفن.",
            },
            {
              en: "Dietary and accessibility needs, so the kitchen and the guide know before you arrive.",
              fa: "رژیم غذایی و هر نیازی که برای رفت‌وآمد و دسترسی دارید، تا آشپزخانه و راهنما پیش از رسیدنتان بدانند.",
            },
          ],
        },
      ],
    },
    {
      id: "sample-who-sees-it",
      title: { en: "Sample policy: who sees it", fa: "سیاست نمونه: چه کسانی آن را می‌بینند" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "We pass these details to the hotels, guides and carriers on your trip, and each gets only what it needs: a hotel gets the names and the diet, a carrier the names as in the passport. Some of them are in other countries, because that is where your trip goes.",
            fa: "این اطلاعات را به هتل‌ها، راهنماها و شرکت‌های حمل‌ونقل همان سفر می‌دهیم و به هرکدام فقط همان قدر که لازم دارد: هتل نام و رژیم غذایی را می‌گیرد و شرکت حمل‌ونقل نام مطابق گذرنامه را. بعضی از آن‌ها در کشورهای دیگرند، چون سفر شما همان‌جاست.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "We don't sell your details, and we use a traveler's dietary or accessibility note only for that trip.",
            fa: "اطلاعات شما را نمی‌فروشیم و نکته‌های غذایی یا حرکتی مسافر را فقط برای همان سفر به کار می‌بریم.",
          },
        },
      ],
    },
    {
      id: "sample-your-say",
      title: { en: "Sample policy: your say", fa: "سیاست نمونه: انتخاب با شماست" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "We always send the e-mails a booking needs: confirmation, payment reminders and your trip pack. Everything else is your choice, and you can switch it off.",
            fa: "ایمیل‌هایی را که رزرو لازم دارد همیشه می‌فرستیم: تأیید رزرو، یادآوری پرداخت و بستهٔ سفر. بقیه با خود شماست و می‌توانید خاموشش کنید.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "You can ask us to show, correct or remove what we hold about you, and the desk replies within 1 working day. Invoices and payment records for past bookings are kept for as long as accounting rules require.",
            fa: "می‌توانید بخواهید اطلاعاتی را که از شما داریم نشانتان بدهیم، اصلاح کنیم یا پاک کنیم؛ دفتر ما ظرف یک روز کاری جواب می‌دهد. فاکتورها و سوابق پرداخت رزروهای گذشته تا مدتی که قانون و حسابداری لازم می‌داند نگه داشته می‌شود.",
          },
        },
      ],
    },
    {
      id: "for-the-operators-lawyer",
      title: { en: "What the operator's lawyer fills in", fa: "آنچه وکیل گرداننده باید بنویسد" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "This template stores nothing on a server, so it has nothing true to say on the points below. We have left them out rather than make them up. A real operator's lawyer writes them, under the data-protection law that applies to the business and its customers.",
            fa: "این قالب چیزی روی سرور نگه نمی‌دارد، پس دربارهٔ موردهای زیر حرف درستی برای گفتن ندارد. به‌جای اینکه جوابی از خودمان بسازیم، آن‌ها را ننوشته‌ایم. وکیل گرداننده می‌نویسدشان، طبق قانون حفاظت از داده که برای آن کسب‌وکار و مشتری‌هایش معتبر است.",
          },
        },
        {
          type: "list",
          items: [
            { en: "How long each kind of data is kept.", fa: "هر نوع داده تا چه مدت نگه داشته می‌شود." },
            { en: "How it is protected.", fa: "چطور از آن محافظت می‌شود." },
            { en: "What happens, and who is told, if data is lost or exposed.", fa: "اگر داده‌ای گم یا فاش شد چه می‌شود و به چه کسی خبر می‌دهند." },
            { en: "The legal grounds for using it, and for sending it abroad.", fa: "با چه پشتوانهٔ قانونی از آن استفاده می‌شود و به خارج فرستاده می‌شود." },
            { en: "Whom to write to about it.", fa: "برای پرسش دربارهٔ داده‌ها باید به چه کسی نوشت." },
          ],
        },
      ],
    },
  ],
}
