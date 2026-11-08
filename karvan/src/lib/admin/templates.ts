import { siteConfig } from "@/config/site"
import type { ISODate } from "@/lib/clock"
import { formatMoney } from "@/lib/currency"
import { formatDay } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"

/**
 * The console's message templates (§10.4's composer, the bulk reminder, Send confirmation, a departure's "message all"), in both languages,
 * written as a traveler would read them. Loaded when someone reaches for one: the composer, a quick action or the API that fills it. Nothing is
 * sent anywhere: a filled template becomes a row in the booking's conversation (P7b). Open question for Ramin: every word here.
 */

export const TEMPLATE_IDS = ["confirmation", "reminder", "payment_link", "pretrip", "departure"] as const
export type TemplateId = (typeof TEMPLATE_IDS)[number]

type Text = { subject: string; body: string }

const TEMPLATES: Record<TemplateId, Record<Locale, Text>> = {
  confirmation: {
    en: {
      subject: "Booking {{ref}} is confirmed",
      body: "Dear {{firstName}},\n\nYour place on {{tour}}, leaving {{startDate}}, is confirmed. Your reference is {{ref}}.\n\nYour voucher and invoice are on your trip's page: {{link}}\n\nIf anything changes, reply here and we'll take care of it.\n\n{{agent}}, Karvan",
    },
    fa: {
      subject: "رزرو {{ref}} قطعی شد",
      body: "{{firstName}} عزیز،\n\nجای شما در سفر «{{tour}}» با حرکت در {{startDate}} قطعی شد. شمارهٔ رزروتان {{ref}} است.\n\nواچر و صورتحساب در صفحهٔ سفرتان است: {{link}}\n\nاگر چیزی تغییر کرد، همین‌جا بنویسید تا پیگیری کنیم.\n\n{{agent}}، کاروان",
    },
  },
  reminder: {
    en: {
      subject: "A reminder about {{ref}}: {{amount}} due {{dueDate}}",
      body: "Dear {{firstName}},\n\nA friendly reminder that {{amount}} is due on {{dueDate}} for {{tour}}, leaving {{startDate}}.\n\nYou can pay it from your trip's page: {{link}}\n\nIf you've already paid, thank you, and please ignore this note.\n\n{{agent}}, Karvan",
    },
    fa: {
      subject: "یادآوری رزرو {{ref}}: {{amount}} تا {{dueDate}}",
      body: "{{firstName}} عزیز،\n\nیادآوری می‌کنیم که {{amount}} از هزینهٔ سفر «{{tour}}» (حرکت در {{startDate}}) تا {{dueDate}} باید پرداخت شود.\n\nاز صفحهٔ سفرتان می‌توانید پرداخت کنید: {{link}}\n\nاگر پرداخت کرده‌اید، سپاسگزاریم و این پیام را نادیده بگیرید.\n\n{{agent}}، کاروان",
    },
  },
  payment_link: {
    en: {
      subject: "Your payment link for {{ref}}",
      body: "Dear {{firstName}},\n\nHere's the link to pay {{amount}} for {{tour}}, leaving {{startDate}}: {{link}}\n\nThe seats are held for you while you pay.\n\n{{agent}}, Karvan",
    },
    fa: {
      subject: "پیوند پرداخت رزرو {{ref}}",
      body: "{{firstName}} عزیز،\n\nاین پیوند پرداخت {{amount}} برای سفر «{{tour}}» با حرکت در {{startDate}} است: {{link}}\n\nتا پرداخت کنید، جایتان برایتان نگه داشته می‌شود.\n\n{{agent}}، کاروان",
    },
  },
  pretrip: {
    en: {
      subject: "Getting ready for {{tour}}",
      body: "Dear {{firstName}},\n\n{{tour}} leaves on {{startDate}}. Your day-by-day plan, packing list and documents are on your trip's page: {{link}}\n\nPlease check that every passport is valid for six months after you travel.\n\n{{agent}}, Karvan",
    },
    fa: {
      subject: "آماده شدن برای «{{tour}}»",
      body: "{{firstName}} عزیز،\n\nسفر «{{tour}}» در {{startDate}} حرکت می‌کند. برنامهٔ روزبه‌روز، فهرست وسایل و مدارک در صفحهٔ سفرتان است: {{link}}\n\nلطفاً مطمئن شوید همهٔ گذرنامه‌ها تا شش ماه پس از سفر اعتبار دارند.\n\n{{agent}}، کاروان",
    },
  },
  departure: {
    en: {
      subject: "{{tour}}, {{startDate}}: a note for your group",
      body: "Dear {{firstName}},\n\nA note for everyone on {{tour}}, leaving {{startDate}}.\n\n\n\n{{agent}}, Karvan",
    },
    fa: {
      subject: "«{{tour}}»، {{startDate}}: پیامی برای گروه شما",
      body: "{{firstName}} عزیز،\n\nپیامی برای همهٔ همسفران «{{tour}}» با حرکت در {{startDate}}.\n\n\n\n{{agent}}، کاروان",
    },
  },
}

export type TemplateFacts = { firstName: string; ref: string; tour: string; startDate: ISODate; amountCents: number; dueDate: ISODate | null; agent: string }

/** A template with a booking's facts in it, in that language: Persian digits and the Jalali day in Persian, US dollars as the book keeps them. */
export function fillTemplate(id: TemplateId, locale: Locale, facts: TemplateFacts): Text {
  const link = `${siteConfig.url}${locale === "fa" ? "/fa" : ""}/account/trips/${facts.ref}`
  const values: Record<string, string> = {
    firstName: facts.firstName,
    ref: facts.ref,
    tour: facts.tour,
    startDate: formatDay(locale, facts.startDate, "long"),
    amount: formatMoney(locale, facts.amountCents, { currency: "USD", precise: true }),
    dueDate: facts.dueDate ? formatDay(locale, facts.dueDate, "long") : formatDay(locale, facts.startDate, "long"),
    link,
    agent: facts.agent,
  }
  const fill = (text: string) => text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => values[key] ?? "")
  const text = TEMPLATES[id][locale]
  return { subject: fill(text.subject), body: fill(text.body) }
}

/** Both languages at once, for a message whose reader's language the book decides. */
export const fillBoth = (id: TemplateId, facts: { en: TemplateFacts; fa: TemplateFacts }) => {
  const en = fillTemplate(id, "en", facts.en)
  const fa = fillTemplate(id, "fa", facts.fa)
  return { subject: { en: en.subject, fa: fa.subject }, body: { en: en.body, fa: fa.body } }
}
