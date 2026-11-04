import type { LegalDoc } from "@/lib/content/types"

/** The site's terms, true of a demo: nothing is booked, nothing is paid, and the law is left for whoever runs a real copy. */
export const termsDoc: LegalDoc = {
  slug: "terms",
  title: { en: "Terms of use", fa: "شرایط استفاده" },
  lead: {
    en: "The rules for using this site, which is the demo of a template: what it is, what it isn't, and what belongs to whom.",
    fa: "قاعده‌های استفاده از این سایت، که دموی یک قالب است: چیست، چه نیست و هر چیز مال کیست.",
  },
  updatedDaysAgo: 41,
  sections: [
    {
      id: "sample-text",
      title: { en: "Read this first", fa: "اول این را بخوانید" },
      blocks: [
        {
          type: "note",
          text: {
            en: "These terms are a specimen. They were drafted for Karvan Journeys Ltd., a fictional company, to show the template with a long legal page in it. If you build a real business on the template, a lawyer has to write your own terms before anyone relies on them.",
            fa: "این شرایط یک نمونه است. برای شرکت سفرهای کاروان نوشته شده که شرکتی خیالی است، تا قالب را با یک صفحهٔ حقوقی بلند ببینید. اگر روی این قالب کسب‌وکار واقعی می‌سازید، پیش از آنکه کسی به این متن تکیه کند باید وکیل شرایط خودتان را بنویسد.",
          },
        },
      ],
    },
    {
      id: "who-we-are",
      title: { en: "Who we are", fa: "ما که هستیم" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "Karvan Journeys Ltd. is an invented tour operator, with a head office in Istanbul and a small trip desk in Isfahan. Its details are in the site's footer, and they are invented too. Wherever these terms say “we”, they mean that company.",
            fa: "شرکت سفرهای کاروان یک شرکت تور ساختگی است، با دفتر مرکزی در استانبول و میز کوچک طراحی سفر در اصفهان. مشخصاتش در پایین هر صفحه هست و آن‌ها هم ساختگی‌اند. هرجا در این متن گفته‌ایم «ما»، منظور همین شرکت است.",
          },
        },
      ],
    },
    {
      id: "a-demo",
      title: { en: "This site is a demo", fa: "این سایت نمایشی است" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "Everything here is the demo of a website template. You can search, book, pay, send messages and sign in, and none of it is real: no trip is booked, no money moves, and nobody at a desk reads what you write.",
            fa: "همهٔ آنچه اینجا می‌بینید دموی یک قالب وب‌سایت است. می‌توانید جست‌وجو کنید، رزرو کنید، پرداخت کنید، پیام بفرستید و وارد حساب شوید، ولی هیچ‌کدام واقعی نیست: سفری رزرو نمی‌شود، پولی جابه‌جا نمی‌شود و پشت هیچ میزی کسی نوشته‌هایتان را نمی‌خواند.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "What you type stays in your browser. The privacy page says exactly where.",
            fa: "نوشته‌هایتان در مرورگر خودتان می‌ماند. صفحهٔ حریم خصوصی دقیق می‌گوید کجا.",
          },
        },
        {
          type: "note",
          text: {
            en: "Don't type real card numbers, passwords or passport details here. Nothing on this site needs them.",
            fa: "شمارهٔ کارت، رمز عبور یا مشخصات گذرنامهٔ واقعی‌تان را اینجا وارد نکنید. هیچ بخشی از این سایت به آن‌ها نیاز ندارد.",
          },
        },
      ],
    },
    {
      id: "using-the-site",
      title: { en: "Using the site", fa: "استفاده از سایت" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "Press every button. That is what a demo is for. The worst that can happen is a browser full of test bookings, and Reset demo data clears those.",
            fa: "روی هر دکمه‌ای که خواستید بزنید؛ دمو برای همین است. بدترین اتفاق این است که مرورگرتان پر از رزرو آزمایشی شود، که «بازنشانی داده‌های دمو» آن را هم پاک می‌کند.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "We ask two things. Don't try to break into the site or overload it. And don't present it, or a copy of it, as a real company selling real trips: the names, prices and reviews are invented, and someone could be misled.",
            fa: "فقط دو خواهش داریم. برای نفوذ به سایت یا از کار انداختنش تلاش نکنید. و این سایت یا نسخه‌ای از آن را به‌جای شرکتی واقعی که سفر واقعی می‌فروشد جا نزنید: نام‌ها، قیمت‌ها و نظرها ساختگی‌اند و ممکن است کسی گول بخورد.",
          },
        },
      ],
    },
    {
      id: "prices-and-currencies",
      title: { en: "Prices and currencies", fa: "قیمت و ارز" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "Prices in this template are set in US dollars. If you choose another currency, the figure comes from a table of rates fixed in the template. Those rates don't move on their own and follow no market.",
            fa: "قیمت‌ها در این قالب به دلار آمریکا تعیین شده‌اند. اگر ارز دیگری انتخاب کنید، عدد از جدولی می‌آید که نرخ‌هایش در خود قالب ثابت شده. این نرخ‌ها خودبه‌خود عوض نمی‌شوند و ربطی به بازار ندارند.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "So a price shown in euros, lira or tomans is an approximate figure for display. It isn't a quote. On a real site the operator decides which rate applies and says so before you pay.",
            fa: "پس قیمتی که به یورو یا لیر یا تومان می‌بینید فقط عددی تقریبی برای نمایش است و قیمت قطعی نیست. در سایت واقعی، گرداننده خودش نرخ را تعیین می‌کند و پیش از پرداخت اعلام می‌کند.",
          },
        },
      ],
    },
    {
      id: "accounts",
      title: { en: "Accounts", fa: "حساب کاربری" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "Sign-in is a demo too. An account here is a role the demo shows you in, as guest, traveler or admin, and that choice is kept on your device. No account exists on any server, and no account details leave your browser.",
            fa: "ورود به حساب هم نمایشی است. حساب اینجا یعنی نقشی که دمو شما را با آن نشان می‌دهد، مهمان یا مسافر یا مدیر، و این انتخاب روی دستگاه خودتان می‌ماند. روی هیچ سروری حسابی ساخته نمی‌شود و اطلاعات حساب از مرورگرتان بیرون نمی‌رود.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "Who may open an account, and what happens when one is closed, belongs in a real operator's terms. Their lawyer writes that.",
            fa: "اینکه چه کسی می‌تواند حساب باز کند و بستن حساب چه نتیجه‌ای دارد، جایش در شرایط یک گردانندهٔ واقعی است و نوشتنش با وکیل اوست.",
          },
        },
      ],
    },
    {
      id: "content-and-photographs",
      title: { en: "Content and photographs", fa: "محتوا و عکس‌ها" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "The photographs keep their own licences, and the Image credits page lists each one with its author and licence. Many are under CC BY-SA, so anyone reusing them has to credit the author and share changes under the same licence. They aren't ours to give away.",
            fa: "هر عکس مجوز خودش را دارد و صفحهٔ «منبع عکس‌ها» نام عکاس و مجوز هرکدام را آورده است. بسیاری از آن‌ها مجوز CC BY-SA دارند؛ پس هر کس دوباره از آن‌ها استفاده کند باید نام عکاس را بیاورد و تغییراتش را با همان مجوز منتشر کند. این عکس‌ها مال ما نیستند که به کسی ببخشیم.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "The faces beside reviews and staff names are generated illustrations, not photographs, so no real person's picture sits beside an invented name. The map shows OpenStreetMap data.",
            fa: "چهره‌های کنار نظرها و نام کارکنان تصویرسازی‌اند، نه عکس؛ پس عکس هیچ آدم واقعی کنار نامی ساختگی نیامده است. داده‌های نقشه از OpenStreetMap است.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "The template's code is under the MIT licence, which covers the code and not these photographs.",
            fa: "کد این قالب مجوز MIT دارد که فقط کد را در بر می‌گیرد، نه این عکس‌ها را.",
          },
        },
      ],
    },
    {
      id: "links",
      title: { en: "Links to other sites", fa: "پیوند به سایت‌های دیگر" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "Some links lead to sites we don't run, such as WhatsApp, the social networks, the app stores, OpenStreetMap and Wikimedia Commons. We don't answer for what is on them, and their own terms apply once you are there. None of them opens until you click.",
            fa: "بعضی پیوندها به سایت‌هایی می‌روند که ما اداره‌شان نمی‌کنیم، مثل واتس‌اپ، شبکه‌های اجتماعی، فروشگاه‌های برنامه، OpenStreetMap و Wikimedia Commons. مسئول محتوای آن‌ها نیستیم و آنجا شرایط خودشان برقرار است. تا رویشان نزنید هیچ‌کدام باز نمی‌شود.",
          },
        },
      ],
    },
    {
      id: "liability",
      title: { en: "What we can answer for", fa: "مسئولیت ما تا کجاست" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "We have taken care over this template, and it can still hold mistakes. What it says about places, visas and prices was written for a demo, so don't plan a real trip on it alone.",
            fa: "در ساخت این قالب دقت کرده‌ایم، ولی باز هم ممکن است اشتباهی در آن باشد. آنچه دربارهٔ مقصدها، ویزا و قیمت‌ها نوشته شده برای یک دمو است؛ پس برای سفر واقعی فقط به آن تکیه نکنید.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "The site is offered as it is, and we don't promise that it will always be up or free of errors. Nothing here takes away a right that the law of the place you live gives you and that can't be signed away.",
            fa: "سایت همین‌طور که هست در اختیار شماست و قول نمی‌دهیم همیشه در دسترس یا بی‌خطا باشد. هیچ‌چیز در این متن حقی را که قانون محل زندگی‌تان به شما داده و نمی‌شود از آن گذشت، از شما نمی‌گیرد.",
          },
        },
      ],
    },
    {
      id: "which-law",
      title: { en: "Which law applies", fa: "کدام قانون حاکم است" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "To be filled in by the operator. So are the courts, and how a dispute gets settled. The template can't answer this for you, because it depends on where a business is and whom it serves.",
            fa: "این را باید گردانندهٔ سایت پر کند؛ دادگاه صالح و راه حل اختلاف را هم همین‌طور. قالب نمی‌تواند به‌جای شما جواب بدهد، چون همه‌چیز به این بستگی دارد که کسب‌وکار کجاست و به چه کسانی خدمات می‌دهد.",
          },
        },
      ],
    },
  ],
}
