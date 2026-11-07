import { expect, test } from "@playwright/test"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"

import en from "../../messages/en.json"
import fa from "../../messages/fa.json"
import { siteConfig } from "../../src/config/site"
import { aboutContent } from "../../src/lib/content/about"
import { careersContent } from "../../src/lib/content/careers"
import { giftContent } from "../../src/lib/content/gift-cards"
import { JOURNAL_TAGS, POST_TAGS } from "../../src/lib/content/journal-tags"
import { legalDocs, storageKeys } from "../../src/lib/content/legal"
import { THIRD_PARTIES } from "../../src/lib/content/legal/third-parties"
import { partnerContent } from "../../src/lib/content/partners"
import { journalPosts } from "../../src/lib/mock/content/journal"
import { agentContent } from "../../src/lib/mock/content/people"
import { helpArticles } from "../../src/lib/mock/content/support-content"
import photos from "../../src/lib/mock/image-lite.json"
import { readingMinutes } from "../../src/lib/reading-time"
import { amountInCents, checkAmount, GIFT_AMOUNTS, GIFT_LIMITS } from "../../src/lib/site/gift"
import { deskState, isWorkingDay, operatorClock, slotsOn, workingDays } from "../../src/lib/site/contact"
import { foldText, scoreRow, searchRows } from "../../src/lib/site/text-search"
import { readFilters, selectPosts, type JournalRow } from "../../src/lib/site/journal"
import { currentHeading } from "../../src/components/site/editorial/article-toc"

function sourceFiles(dir: string, out: string[] = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) sourceFiles(path, out)
    else if (/\.(ts|tsx)$/.test(name)) out.push(path)
  }
  return out
}
const SOURCE = sourceFiles("src").filter((path) => !/\.fixture\.|[\\/]fixtures[\\/]|[\\/]content[\\/]legal[\\/]/.test(path))
const everything = SOURCE.map((path) => readFileSync(path, "utf8"))

/** Legal text that stays true of the code: what these pages say the template keeps, and calls, is read from the code too. */
test.describe("the legal pages against the code", () => {
  test("every key the template writes is listed, and every listed key exists", () => {
    const found = new Set<string>()
    for (const text of everything) {
      for (const match of text.matchAll(/["'`](karvan[-:][a-z-]+)["'`]/g)) found.add(match[1] as string)
    }
    // Events, a slot name and form field names, not storage.
    const notStorage = /^(karvan:(loading|loaded|load-failed|network-changed|open-booking|account-rail|admin-rail|admin-width|admin-layout|avatar|files)|karvan-image|karvan-ref|karvan-who)$/
    const written = [...found].filter((key) => !notStorage.test(key)).sort()
    expect(storageKeys.map((row) => row.key).sort()).toEqual(written)
  })

  test("the outside hosts a page fetches from are the ones Privacy names", () => {
    const hosts = new Set<string>()
    for (const text of everything) {
      for (const match of text.matchAll(/(?:fetch\(|setWorkerUrl\(|light:\s*|dark:\s*)["'`]https:\/\/([a-z0-9.-]+)/g)) hosts.add(match[1] as string)
    }
    expect([...hosts].sort()).toEqual(THIRD_PARTIES.map((row) => row.host).sort())
  })

  test("the template has no analytics, advertising or cookie code for the policy to hide", () => {
    for (const text of everything) {
      expect(text).not.toMatch(/googletagmanager|google-analytics|gtag\(|fbq\(|document\.cookie/)
    }
    const routing = readFileSync("src/lib/i18n/routing.ts", "utf8")
    expect(routing).toContain("localeCookie: false")
  })

  test("every document says it's sample text and asks for a lawyer, and tables appear where the code owns them", () => {
    for (const doc of Object.values(legalDocs)) {
      const first = JSON.stringify(doc.sections[0])
      expect(first, doc.slug).toMatch(/lawyer/i)
      expect(first, doc.slug).toMatch(/وکیل/)
    }
    const tables = (slug: keyof typeof legalDocs) => legalDocs[slug].sections.flatMap((section) => section.blocks.flatMap((block) => (block.type === "table" ? [block.table] : [])))
    expect(tables("cookies")).toContain("storage")
    expect(tables("privacy")).toContain("third-parties")
    expect(tables("booking-conditions")).toContain("refunds")
  })

  test("no real body is named as something the company belongs to", () => {
    const company = JSON.stringify({ legalDocs, aboutContent, careersContent, partnerContent, giftContent })
    expect(company).not.toMatch(/GDPR|TÜRSAB|TURSAB|IATA|ATOL|B Corp|Travelife|UNESCO|World Travel Awards|Virtuoso|Condé|Lonely Planet|TripAdvisor|Booking\.com/i)
    expect(JSON.stringify(siteConfig.company)).not.toMatch(/tursab|iata|TRSB/i)
  })
})

test.describe("content agrees with itself", () => {
  test("the footer's sentence on hours says what the hours are", () => {
    const { open, close } = siteConfig.company.hours
    expect(en.footer.hours).toContain(`${open}:00`)
    expect(en.footer.hours).toContain(`${close}:00`)
    expect(en.footer.hours).toMatch(/Monday to Saturday/)
    const persian = (value: number) => String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)] as string)
    expect(fa.footer.hours).toContain(persian(open))
    expect(fa.footer.hours).toContain(persian(close))
    expect(siteConfig.company.offices[0]?.address.en).toBe(siteConfig.company.address.en)
    expect(siteConfig.company.offices[0]?.phone).toBe(siteConfig.company.phone)
  })

  test("the commission tiers have agents behind them, and the table's cells match its rows", () => {
    for (const tier of partnerContent.tiers) {
      expect(agentContent.some((agent) => agent.tier === tier.id), tier.id).toBe(true)
      expect(tier.cells.length, tier.id).toBe(partnerContent.rows.length)
    }
  })

  test("About and gift cards don't type a number the book knows", () => {
    const words = JSON.stringify({ a: aboutContent.hero, b: aboutContent.values, c: aboutContent.mission, d: aboutContent.commitments })
    expect(words).not.toMatch(/\b\d+\s*(%|percent|travell?ers|guides|reviews|countries|tours|destinations)\b/i)
    expect(aboutContent.press.every((quote) => ["Tessera Journal", "NORTHWAY MONTHLY", "Orrin & Vale", "the longitude letter", "KESTREL", "Dunmore Gazette", "Atlas Lantern", "SABLEWIND"].includes(quote.outlet))).toBe(true)
  })

  test("every open role has a place, a kind and something to read, and slugs are unique", () => {
    expect(new Set(careersContent.roles.map((role) => role.slug)).size).toBe(careersContent.roles.length)
    for (const role of careersContent.roles) expect(role.doing.length + role.need.length + role.offer.length, role.slug).toBeGreaterThanOrEqual(9)
  })

  test("every post uses the new blocks well: real photos, words before a figure, no map without a place", () => {
    const seen = new Set<string>()
    for (const post of journalPosts) {
      expect(POST_TAGS[post.slug]?.every((tag) => tag in JOURNAL_TAGS), post.slug).toBe(true)
      const types = post.blocks.map((block) => block.type)
      seen.add(types.filter((type) => !["paragraph", "heading", "list", "tip"].includes(type)).join())
      expect(types.some((type) => ["quote", "gallery", "map", "tours"].includes(type)), post.slug).toBe(true)
      post.blocks.forEach((block, index) => {
        if (block.type === "gallery") for (const id of block.photoIds) expect(photos, `${post.slug} ${id}`).toHaveProperty(id)
        if (block.type === "heading") expect(["gallery", "map", "tours"].includes(post.blocks[index + 1]?.type ?? "end"), `${post.slug} heading ${index}`).toBe(false)
      })
    }
    expect(seen.size, "no two posts share a pattern").toBeGreaterThan(10)
    const all = journalPosts.find((post) => post.slug === "three-days-in-isfahan")
    expect(new Set(all?.blocks.map((block) => block.type))).toEqual(new Set(["paragraph", "heading", "list", "tip", "quote", "gallery", "map", "tours"]))
    for (const slug of ["how-to-read-a-cancellation-policy", "small-group-or-private"]) expect(journalPosts.find((post) => post.slug === slug)?.blocks.some((block) => block.type === "map"), slug).toBe(false)
  })

  test("every story and help article has a contents list worth having, with words under each heading", () => {
    const check = (id: string, blocks: readonly { type: string }[], least: number) => {
      expect(blocks.filter((block) => block.type === "heading").length, id).toBeGreaterThanOrEqual(least)
      blocks.forEach((block, index) => {
        if (block.type === "heading") expect(["paragraph", "list", "tip"].includes(blocks[index + 1]?.type ?? "end"), `${id} heading ${index}`).toBe(true)
      })
    }
    for (const post of journalPosts) check(post.slug, post.blocks, 3)
    for (const article of helpArticles) check(article.slug, article.blocks, 2)
  })

  test("read time is computed per language and differs where the text does", () => {
    for (const post of journalPosts) {
      for (const locale of ["en", "fa"] as const) expect(readingMinutes(post.blocks, locale)).toBeGreaterThanOrEqual(1)
    }
    const different = journalPosts.filter((post) => readingMinutes(post.blocks, "en") !== readingMinutes(post.blocks, "fa"))
    expect(different.length).toBeGreaterThan(0)
  })
})

test.describe("searching Persian", () => {
  const row = { title: "پیش‌پرداخت و زمان تسویه", summary: "۲۵ درصد هنگام رزرو", text: foldText("کارت هدیه را نگه دارید و تا ۶۰ روز مانده پرداخت کنید. یک کارت ايراني") }

  test("ی and ي, ک and ك, one spelling", () => {
    expect(scoreRow(row, "ايراني")).toBeGreaterThan(0)
    expect(scoreRow(row, "ایرانی")).toBeGreaterThan(0)
    expect(scoreRow(row, "كارت")).toBeGreaterThan(0)
    expect(scoreRow(row, "کارت")).toBeGreaterThan(0)
  })

  test("a half-space may be typed as a space, or not at all", () => {
    expect(scoreRow(row, "پیش‌پرداخت")).toBeGreaterThan(0)
    expect(scoreRow(row, "پیش پرداخت")).toBeGreaterThan(0)
    expect(scoreRow(row, "پیشپرداخت")).toBeGreaterThan(0)
  })

  test("Persian, Arabic and Latin digits", () => {
    expect(scoreRow(row, "۶۰")).toBeGreaterThan(0)
    expect(scoreRow(row, "60")).toBeGreaterThan(0)
    expect(scoreRow(row, "٦٠")).toBeGreaterThan(0)
    expect(scoreRow(row, "25")).toBeGreaterThan(0)
  })

  test("a word that isn't there finds nothing, and every word must be there", () => {
    expect(scoreRow(row, "اصفهان")).toBe(0)
    expect(scoreRow(row, "پیش‌پرداخت اصفهان")).toBe(0)
  })

  test("all 30 help articles are found by their own title in both languages", () => {
    const rows = helpArticles.map((article) => ({ slug: article.slug, title: article.title.en, summary: article.summary.en, text: foldText(`${article.title.fa} ${article.summary.fa}`) }))
    for (const article of helpArticles) {
      expect(searchRows(rows, article.title.en, 30).map((hit) => hit.slug), article.slug).toContain(article.slug)
      expect(searchRows(rows, article.title.fa, 30).map((hit) => hit.slug), article.slug).toContain(article.slug)
    }
  })

  test("a title beats a mention in the body", () => {
    const hits = searchRows([{ slug: "body", title: "a", summary: "b", text: "visa" }, { slug: "title", title: "Visas and entry", summary: "c", text: "d" }], "visa")
    expect(hits[0]?.slug).toBe("title")
  })
})

test.describe("the journal's filter", () => {
  const rows: JournalRow[] = Array.from({ length: 18 }, (_, index) => ({ slug: `p${index}`, category: index % 2 ? "food" : "guides", authorId: index < 9 ? "a" : "b", tags: index % 3 ? ["iran"] : ["money"], title: `Title ${index}`, summary: "s", text: "t" }))

  test("unfiltered, the newest is the feature and pages hold the rest", () => {
    const result = selectPosts(rows, readFilters({}))
    expect(result.total).toBe(17)
    expect(result.pages).toBe(3)
    expect(result.shown[0]).toBe("p1")
    expect(result.shown.length).toBe(6)
  })

  test("filtered, the newest is among the results", () => {
    expect(selectPosts(rows, readFilters({ category: "guides" })).shown).toContain("p0")
  })

  test("a page past the end lands on the last page, and garbage on the first", () => {
    expect(selectPosts(rows, readFilters({ page: "99" })).page).toBe(3)
    expect(selectPosts(rows, readFilters({ page: "abc" })).page).toBe(1)
    expect(selectPosts(rows, readFilters({ page: "-3" })).page).toBe(1)
  })

  test("filters combine and an impossible one finds nothing", () => {
    expect(selectPosts(rows, readFilters({ category: "food", author: "a", tag: "iran" })).total).toBeGreaterThan(0)
    expect(selectPosts(rows, readFilters({ q: "nothing-like-this" })).total).toBe(0)
  })
})

test.describe("which heading is current", () => {
  const viewport = 900

  test("above the first heading, the first", () => {
    expect(currentHeading([1200, 2400, 3600], 5000, viewport)).toBe(0)
  })

  test("a heading counts once it crosses a line a third of the way down", () => {
    expect(currentHeading([-200, 200, 1400], 5000, viewport)).toBe(1)
  })

  test("a short last section still gets its turn when the page can't scroll it to the line", () => {
    // The article's end is on screen, and the last heading is below the reading line: it can never reach it.
    expect(currentHeading([-1400, 500, 700], 900, viewport)).toBe(2)
    expect(currentHeading([-1400, 500, 700], 1200, viewport)).toBe(1)
  })
})

test.describe("the video call's clock", () => {
  // Wednesday 4 November 2026, 11:00 in Istanbul (08:00 UTC).
  const wednesday = Date.UTC(2026, 10, 4, 8, 0)

  test("working days match the footer: Monday to Saturday", () => {
    expect(isWorkingDay("2026-11-08")).toBe(false)
    expect(isWorkingDay("2026-11-07")).toBe(true)
    expect(workingDays("2026-11-07", 3)).toEqual(["2026-11-07", "2026-11-09", "2026-11-10"])
    expect(siteConfig.company.hours.days).toEqual([1, 2, 3, 4, 5, 6])
  })

  test("only future slots today, the lead time kept, none after closing", () => {
    const today = slotsOn("2026-11-04", wednesday)
    expect(today[0]?.at).toBe("2026-11-04T08:30:00.000Z")
    expect(today.at(-1)?.at).toBe("2026-11-04T14:30:00.000Z")
    expect(slotsOn("2026-11-04", Date.UTC(2026, 10, 4, 15, 0))).toEqual([])
    const tomorrow = slotsOn("2026-11-05", wednesday)
    expect(tomorrow.length).toBe(18)
    expect(tomorrow[0]?.at).toBe("2026-11-05T06:00:00.000Z")
  })

  test("the desk's state follows the hours, over a Sunday too", () => {
    expect(deskState(wednesday).open).toBe(true)
    const night = deskState(Date.UTC(2026, 10, 4, 16, 0))
    expect(night.open).toBe(false)
    if (!night.open) expect(night.opensDay).toBe("2026-11-05")
    const saturdayNight = deskState(Date.UTC(2026, 10, 7, 16, 0))
    if (!saturdayNight.open) expect(saturdayNight.opensDay).toBe("2026-11-09")
    expect(operatorClock(wednesday)).toEqual({ day: "2026-11-04", hour: 11 })
  })
})

test.describe("a gift card's amount", () => {
  test("Persian digits and separators read, and limits are stated per currency", () => {
    expect(checkAmount("۵۰۰", "USD")).toEqual({ ok: true, amount: 500 })
    expect(checkAmount("۱۵٬۰۰۰٬۰۰۰", "IRT")).toEqual({ ok: true, amount: 15_000_000 })
    expect(checkAmount("10", "USD")).toEqual({ ok: false, reason: "low" })
    expect(checkAmount("9000", "USD")).toEqual({ ok: false, reason: "high" })
    expect(checkAmount("", "USD")).toEqual({ ok: false, reason: "empty" })
    expect(checkAmount("ten", "USD")).toEqual({ ok: false, reason: "invalid" })
  })

  test("every chip is within its currency's limits", () => {
    for (const [currency, chips] of Object.entries(GIFT_AMOUNTS)) {
      const { min, max } = GIFT_LIMITS[currency as keyof typeof GIFT_LIMITS]
      for (const chip of chips) {
        expect(chip, currency).toBeGreaterThanOrEqual(min)
        expect(chip, currency).toBeLessThanOrEqual(max)
      }
    }
    expect(amountInCents(100, "USD")).toBe(10_000)
    expect(amountInCents(11_500_000, "IRT")).toBe(10_000)
  })
})
