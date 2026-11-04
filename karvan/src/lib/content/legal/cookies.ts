import type { LegalDoc } from "@/lib/content/types"

/** True of the template as it ships: no cookies, and a consent card that records an answer nothing reads yet. Change this page when a script or a form changes that. */
export const cookiesDoc: LegalDoc = {
  slug: "cookies",
  title: { en: "Cookie policy", fa: "سیاست کوکی‌ها" },
  lead: {
    en: "This site sets no cookies. Here is what it keeps in your browser instead, and what the card on your first visit really does.",
    fa: "این سایت کوکی نمی‌گذارد. اینجا می‌گوییم به‌جایش چه چیزی در مرورگرتان نگه می‌دارد و کارتی که در بازدید اول می‌بینید واقعاً چه کاری می‌کند.",
  },
  updatedDaysAgo: 18,
  sections: [
    {
      id: "sample-text",
      title: { en: "This is sample text", fa: "این متن نمونه است" },
      blocks: [
        {
          type: "note",
          text: {
            en: "This page is sample text for Karvan Journeys Ltd., a company that doesn't exist. It was written to show the template. If you use the template for a real business, have a lawyer write your own before you go live.",
            fa: "این صفحه متن نمونه‌ای است برای شرکت سفرهای کاروان، شرکتی که وجود خارجی ندارد. آن را نوشته‌ایم تا قالب را پر و کامل ببینید. اگر این قالب را برای کسب‌وکاری واقعی به کار می‌برید، پیش از راه‌اندازی بدهید وکیل متن خودتان را بنویسد.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "What it says about storage is still true of the template as it ships. Add a script or a form, and this page has to change with it.",
            fa: "با این حال، آنچه دربارهٔ ذخیره‌سازی می‌گوید دربارهٔ همین قالب، به همان شکلی که عرضه شده، درست است. اگر اسکریپت یا فرم تازه‌ای اضافه کنید، این صفحه هم باید با آن عوض شود.",
          },
        },
      ],
    },
    {
      id: "no-cookies",
      title: { en: "There are no cookies here", fa: "اینجا کوکی نداریم" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "The name of this page is the one people look for, but nothing in the template writes a cookie. Even the usual language cookie is switched off: the address of the page decides the language.",
            fa: "اسم این صفحه همان است که مردم دنبالش می‌گردند، ولی هیچ جای قالب کوکی نمی‌نویسد. حتی کوکی معمول زبان هم خاموش است: زبان را نشانی صفحه تعیین می‌کند.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "There is no analytics script, no advertising script, no tracking pixel and no third-party cookie either. This template doesn't count your visits, and it doesn't follow you to other sites.",
            fa: "اسکریپت آمار، اسکریپت تبلیغات، پیکسل ردیابی و کوکی شخص ثالث هم در کار نیست. این قالب بازدیدهای شما را نمی‌شمارد و دنبالتان تا سایت‌های دیگر نمی‌آید.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "The one outside server the template ever calls is the map's. The privacy page explains that call.",
            fa: "تنها سرور بیرونی که قالب سراغش می‌رود سرور نقشه است. توضیحش در صفحهٔ حریم خصوصی آمده.",
          },
        },
      ],
    },
    {
      id: "what-the-site-keeps",
      title: { en: "What the site keeps instead", fa: "به‌جای کوکی چه چیزی نگه می‌داریم" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "What you choose and type is kept in your own browser, on your device, in two places. Neither is sent to anyone.",
            fa: "آنچه انتخاب می‌کنید یا می‌نویسید در مرورگر خودتان، روی دستگاه خودتان، در دو جا نگه داشته می‌شود. هیچ‌کدام برای کسی فرستاده نمی‌شود.",
          },
        },
        {
          type: "list",
          items: [
            {
              en: "Local: it stays after you close the browser, until you or the site remove it.",
              fa: "محلی (local): بعد از بستن مرورگر هم می‌ماند، تا وقتی خودتان یا سایت پاکش کنید.",
            },
            {
              en: "Session: it belongs to one tab, and it goes when you close that tab.",
              fa: "نشست (session): مال همان یک زبانه است و با بستن زبانه از بین می‌رود.",
            },
          ],
        },
        { type: "table", table: "storage" },
        {
          type: "paragraph",
          text: {
            en: "The table lists every key the template writes, and shows which ones can hold your own words.",
            fa: "جدول همهٔ کلیدهایی را که قالب می‌نویسد فهرست می‌کند و نشان می‌دهد نوشته‌های خودتان در کدام‌ها ممکن است باشد.",
          },
        },
      ],
    },
    {
      id: "the-card",
      title: { en: "What the card on your first visit records", fa: "کارت بازدید اول چه چیزی را ثبت می‌کند" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "On your first visit a card offers four lines: Necessary, Preferences, Analytics and Marketing. It says cookies because that is the word people know.",
            fa: "در بازدید اول کارتی باز می‌شود با چهار گزینه: ضروری، ترجیحات، آمار و تبلیغات. اسم کوکی را می‌آورد چون این کلمه‌ای است که مردم می‌شناسند.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "Necessary is always on, so there is nothing to answer. For the other three, your answer is written on this device under the key karvan-consent, and the card stops asking. Cookie settings, at the foot of the page, brings it back.",
            fa: "«ضروری» همیشه روشن است و سؤالی ندارد. برای سه گزینهٔ دیگر، جوابتان روی همین دستگاه زیر کلید karvan-consent ثبت می‌شود و کارت دیگر سؤال نمی‌کند. با «تنظیمات کوکی» در پایین صفحه دوباره بازش می‌کنید.",
          },
        },
      ],
    },
    {
      id: "what-the-card-does-not-change",
      title: { en: "What the card doesn't change", fa: "کارت چه چیزی را عوض نمی‌کند" },
      blocks: [
        {
          type: "note",
          text: {
            en: "Today the card records your answer and does nothing else.",
            fa: "کارت امروز فقط جواب شما را ثبت می‌کند و کار دیگری نمی‌کند.",
          },
        },
        {
          type: "list",
          items: [
            {
              en: "Analytics and Marketing: nothing in the template reads these two answers, because no such script exists to switch. The lines on the card say what they would mean on a site that adds one.",
              fa: "آمار و تبلیغات: هیچ جای قالب این دو جواب را نمی‌خواند، چون اسکریپتی وجود ندارد که با آن‌ها روشن یا خاموش شود. توضیح روی کارت می‌گوید در سایتی که چنین اسکریپتی اضافه کند معنایشان چیست.",
            },
            {
              en: "Preferences: your theme, currency, wishlist and the like stay on your device whatever you answer here, because you asked for each of them yourself.",
              fa: "ترجیحات: ظاهر سایت، ارز، علاقه‌مندی‌ها و چیزهایی از این دست، هر جوابی بدهید روی دستگاهتان می‌مانند، چون هرکدام را خودتان خواسته‌اید.",
            },
            {
              en: "Language: it isn't stored at all. It travels in the page's address.",
              fa: "زبان: اصلاً ذخیره نمی‌شود و در نشانی صفحه است.",
            },
          ],
        },
        {
          type: "paragraph",
          text: {
            en: "So saying no to everything costs you nothing, and saying yes to everything adds nothing.",
            fa: "پس اگر به همه «نه» بگویید چیزی از دست نمی‌دهید و اگر به همه «بله» بگویید چیزی اضافه نمی‌شود.",
          },
        },
      ],
    },
    {
      id: "adding-a-script",
      title: { en: "If you add analytics or advertising", fa: "اگر آمار یا تبلیغات اضافه می‌کنید" },
      blocks: [
        {
          type: "paragraph",
          text: {
            en: "This part is for whoever runs a copy of the template. A site that adds an analytics or advertising script must read the answer under karvan-consent first, and load the script only after a yes. The template won't do that for you.",
            fa: "این بخش برای کسی است که نسخه‌ای از قالب را راه می‌اندازد. سایتی که اسکریپت آمار یا تبلیغات اضافه می‌کند باید اول جواب ثبت‌شده زیر karvan-consent را بخواند و فقط بعد از «بله» اسکریپت را بار کند. قالب این کار را خودش برایتان انجام نمی‌دهد.",
          },
        },
        {
          type: "paragraph",
          text: {
            en: "Then change this page. Say what the script is, who runs it and what it keeps. If it sets cookies, say so, and take out the section that says there are none. Your lawyer will know what the law of the places you serve asks on top of that.",
            fa: "بعد این صفحه را هم عوض کنید. بنویسید اسکریپت چیست، چه کسی آن را اداره می‌کند و چه چیزی نگه می‌دارد. اگر کوکی می‌گذارد همین را بگویید و بخشی را که می‌گوید کوکی نداریم بردارید. اینکه قانون جاهایی که به آن‌ها خدمات می‌دهید چه چیز دیگری می‌خواهد را وکیلتان می‌داند.",
          },
        },
      ],
    },
    {
      id: "clearing-it",
      title: { en: "How to clear it", fa: "چطور پاکش کنید" },
      blocks: [
        {
          type: "list",
          items: [
            {
              en: "Everything: open your browser's site settings and clear the data for this site. That takes both local and session storage.",
              fa: "همه‌چیز: در تنظیمات مرورگر، داده‌های این سایت را پاک کنید. هم حافظهٔ محلی می‌رود و هم حافظهٔ نشست.",
            },
            {
              en: "Demo data only: press Reset demo data in the Demo Navigator. It removes what is under karvan:demo-data, meaning the bookings, reviews, messages and forms you made here. Your theme, wishlist and the other keys stay where they are.",
              fa: "فقط داده‌های دمو: در «راهنمای دمو» دکمهٔ «بازنشانی داده‌های دمو» را بزنید. آنچه زیر karvan:demo-data است پاک می‌شود، یعنی رزروها، نظرها، پیام‌ها و فرم‌هایی که اینجا پر کرده‌اید. ظاهر سایت، علاقه‌مندی‌ها و کلیدهای دیگر سر جایشان می‌مانند.",
            },
            {
              en: "Session keys: close the tab.",
              fa: "کلیدهای نشست: زبانه را ببندید.",
            },
          ],
        },
        {
          type: "paragraph",
          text: {
            en: "If your browser blocks site storage, the site still works, and forgets what you did when you reload.",
            fa: "اگر مرورگرتان حافظهٔ سایت را بسته باشد، سایت باز هم کار می‌کند، فقط با بارگیری دوبارهٔ صفحه هرچه کرده‌اید فراموش می‌شود.",
          },
        },
      ],
    },
  ],
}
