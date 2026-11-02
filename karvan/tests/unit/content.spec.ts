import { expect, test } from "@playwright/test"

import { africaBodies } from "../../src/lib/mock/content/destinations/body/africa"
import { americasBodies } from "../../src/lib/mock/content/destinations/body/americas"
import { asiaBodies } from "../../src/lib/mock/content/destinations/body/asia"
import { europeBodies } from "../../src/lib/mock/content/destinations/body/europe"
import { iranBodies } from "../../src/lib/mock/content/destinations/body/iran"
import { menaBodies } from "../../src/lib/mock/content/destinations/body/mena"
import { oceaniaBodies } from "../../src/lib/mock/content/destinations/body/oceania"
import { destinationCores } from "../../src/lib/mock/content/destinations/core"
import { extras } from "../../src/lib/mock/content/extras"
import { journalPosts } from "../../src/lib/mock/content/journal"
import { banners, couponContent } from "../../src/lib/mock/content/marketing"
import { agentContent, guideContent, namePools, roleRecords, staffContent, supplierContent } from "../../src/lib/mock/content/people"
import { notificationPhrases } from "../../src/lib/mock/content/phrases/notifications"
import { bookingNotes, cancelReasons, customerNotes, giftMessages, leadRequests, refundReasons, rewardLabels, trustNotes, wishlistNames } from "../../src/lib/mock/content/phrases/ops"
import { reviewPhrases } from "../../src/lib/mock/content/phrases/reviews"
import { threadScripts } from "../../src/lib/mock/content/phrases/threads"
import { stays } from "../../src/lib/mock/content/stays"
import { emailTemplates, faqs, helpArticles, helpCategories } from "../../src/lib/mock/content/support-content"
import { flagshipCores } from "../../src/lib/mock/content/tours/core"
import { generatedTours } from "../../src/lib/mock/content/tours/generated"
import { genericTourWords } from "../../src/lib/mock/content/tours/generated-words"
import { regions, travelStyles } from "../../src/lib/mock/content/catalog-misc"
import { tourBody } from "../../src/lib/mock/bodies"
import { buildDb } from "../../src/lib/mock/db"

// A lint over the words themselves. It can't judge whether the Persian is good: a person reads that (DECISIONS §D). It does
// catch what a person skims past: Latin digits, Arabic letters, broken half-spaces, salesy words, and "Lorem ipsum".

type Found = { where: string; text: string; problem: string }

const FA_RULES: [RegExp, string][] = [
  [/[يكة]/, "an Arabic letter (ي ك ة)"],
  [/[0-9]/, "Latin digits"],
  [/[٠-٩]/, "Arabic digits"],
  [/!|！/, "an exclamation mark"],
  [/(^|[\s«(])می\s+[؀-ۿ]/, "«می» without a half-space"],
  [/[؀-ۿ]\s+(ها|های|هایی|هایش|هایشان)(\s|$|[،؛.؟])/, "a plural with a space"],
  [/,/, "a Latin comma"],
  [/\?/, "a Latin question mark"],
  [/تجربه کنید|شگفت‌انگیز|شگفت انگیز|بی‌نظیر|بی نظیر|فراموش‌نشدنی|فراموش نشدنی|در قلب|سفری رویایی|رویایی/, "a salesy calque"],
  [/lorem|ipsum/i, "placeholder text"],
]

const EN_RULES: [RegExp, string][] = [
  [/!/, "an exclamation mark"],
  [/\b(nestled|hidden gem|breathtaking|vibrant|bustling|must-see|unforgettable|paradise|once-in-a-lifetime|stunning)\b/i, "a salesy word"],
  [/lorem|ipsum/i, "placeholder text"],
  [/ {2}/, "a double space"],
]

/** Codes that legitimately hold Latin digits inside Persian text. */
const CODE = /\+1 555 \d+|\{\{?\w+\}?\}|[A-Z]{2,}[-\d]*\d*|[A-Za-z]+\d+|\d+[A-Za-z]+|\.\w+|\w+@\w+/g

function lintFa(text: string, where: string, found: Found[]) {
  if (/ {2}/.test(text)) found.push({ where, text, problem: "a double space" })
  const plain = text.replace(CODE, "")
  for (const [rule, problem] of FA_RULES) {
    if (rule.test(plain)) found.push({ where, text, problem })
  }
}
function lintEn(text: string, where: string, found: Found[]) {
  for (const [rule, problem] of EN_RULES) {
    if (rule.test(text)) found.push({ where, text, problem })
  }
}

/** Walks anything and lints each { en, fa } pair. */
function walk(value: unknown, where: string, found: Found[]) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, `${where}[${index}]`, found))
    return
  }
  if (value === null || typeof value !== "object") return
  const record = value as Record<string, unknown>
  if (typeof record.en === "string" && typeof record.fa === "string") {
    lintEn(record.en, where, found)
    lintFa(record.fa, where, found)
    return
  }
  for (const [key, item] of Object.entries(record)) walk(item, `${where}.${key}`, found)
}

function report(found: Found[]) {
  return found.slice(0, 30).map((item) => `${item.where}: ${item.problem}: ${item.text.slice(0, 90)}`)
}

test("the lint itself catches what it says it does", () => {
  const found: Found[] = []
  for (const bad of ["قیمت 100 است", "سفر می شود", "کتاب ها", "يك سفر", "عالی!", "تجربه‌ای فراموش‌نشدنی", "این,آن", "دو  فاصله"]) lintFa(bad, bad, found)
  expect(new Set(found.map((item) => item.where)).size).toBe(8)
  const clean: Found[] = []
  for (const good of ["سفری می‌شود با کد TRV-W4CA9N و {ref} و {{name}}", "شماره +1 555 0142", "کتاب‌ها و کفش‌هایش", "اردیبهشت و سنگین و آویزان"]) lintFa(good, good, clean)
  expect(clean).toEqual([])
})

test("destinations", () => {
  const found: Found[] = []
  walk(destinationCores, "core", found)
  walk({ ...asiaBodies, ...europeBodies, ...iranBodies, ...menaBodies, ...africaBodies, ...americasBodies, ...oceaniaBodies }, "body", found)
  expect(report(found)).toEqual([])
})

test("tours", async () => {
  const found: Found[] = []
  walk(flagshipCores, "core", found)
  walk(generatedTours, "generated", found)
  walk(genericTourWords, "generic", found)
  const db = buildDb("2026-11-02")
  for (const tour of db.tours) walk(await tourBody(db, tour.id), tour.id, found)
  expect(report(found)).toEqual([])
})

test("catalog, people, marketing", () => {
  const found: Found[] = []
  walk({ stays, extras, regions, travelStyles, staffContent, guideContent, agentContent, supplierContent, roleRecords, couponContent, banners }, "misc", found)
  expect(report(found)).toEqual([])
})

test("journal, help, FAQs, e-mails", () => {
  const found: Found[] = []
  walk({ journalPosts, helpArticles, helpCategories, faqs, emailTemplates }, "words", found)
  expect(report(found)).toEqual([])
})

test("phrases", () => {
  const found: Found[] = []
  walk({ bookingNotes, cancelReasons, customerNotes, giftMessages, leadRequests, refundReasons, rewardLabels, trustNotes, wishlistNames, notificationPhrases }, "ops", found)
  const faReview = JSON.stringify(reviewPhrases.fa).match(/"[^"]+"/g) ?? []
  for (const sentence of faReview) lintFa(sentence.slice(1, -1), "reviews.fa", found)
  const enReview = JSON.stringify(reviewPhrases.en).match(/"[^"]+"/g) ?? []
  for (const sentence of enReview) lintEn(sentence.slice(1, -1), "reviews.en", found)
  threadScripts.forEach((script, index) => {
    for (const message of script.fa.messages) lintFa(message.body, `thread ${index}`, found)
    for (const message of script.en.messages) lintEn(message.body, `thread ${index}`, found)
    lintFa(script.fa.subject, `thread ${index}`, found)
  })
  expect(report(found)).toEqual([])
})

test("one place, one Persian spelling: parallel writers drift, and an Iranian reader notices", () => {
  const text = JSON.stringify({
    destinationCores,
    bodies: { ...asiaBodies, ...europeBodies, ...iranBodies, ...menaBodies, ...africaBodies, ...americasBodies, ...oceaniaBodies },
    flagshipCores,
    generatedTours,
    genericTourWords,
    stays,
    extras,
    journalPosts,
    helpArticles,
    faqs,
    guideContent,
    supplierContent,
  })
  const wrong = ["زنجبار", "لوکسور", "دهبیه", "دوبی", "ال چالتن", "هیگاشی‌یاما", "ناکامه‌گورو", "ماچوپیچو", "پتاگونیا", "کاپادوسیا", "زاینده رود", "تخت‌جمشید", "سی و سه پل", "چهل‌ستون"]
  expect(wrong.filter((word) => text.includes(word))).toEqual([])
})

test("no real or famous names slipped into the pools", () => {
  const banned = /\b(Taylor Swift|Elon Musk|Marriott|Hilton|Hyatt|Emirates|Turkish Airlines|Four Seasons|Aman|Booking\.com|Expedia|Airbnb|TripAdvisor|Intrepid|G Adventures|Exoticca)\b/i
  const text = JSON.stringify({ stays, extras, agentContent, supplierContent, guideContent, staffContent, namePools })
  expect(text.match(banned)).toBeNull()
})

test("generated tours fit their promises", () => {
  expect(generatedTours.length).toBe(36)
  expect(new Set(generatedTours.map((row) => row.code)).size).toBe(36)
  expect(new Set(generatedTours.map((row) => row.slug)).size).toBe(36)
  const db = buildDb("2026-11-02")
  const covered = new Set(db.tours.flatMap((tour) => tour.destinationIds))
  expect(db.destinations.filter((item) => !covered.has(item.id)).map((item) => item.id)).toEqual([])
  for (const style of db.travelStyles) {
    expect(db.tours.filter((tour) => tour.styles.includes(style.slug)).length, style.slug).toBeGreaterThanOrEqual(5)
  }
})
