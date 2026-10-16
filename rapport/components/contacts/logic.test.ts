import { describe, expect, it } from "vitest"
import { buildDemoContacts, DEFAULT_LABELS, SAMPLE_CSV } from "./data"
import { EMPTY_FILTERS, filterContacts, formatPhone, groupContacts, matchField, parseCsv, refinementCount, sidebarCounts, sortContacts, toCsv, toVcf } from "./logic"

const now = new Date(2026, 9, 16, 12).getTime()
const book = buildDemoContacts(now)
const f = (patch: Partial<typeof EMPTY_FILTERS>) => ({ ...EMPTY_FILTERS, ...patch })

describe("demo book", () => {
  it("has 33 people: 25 contacts, 4 spam, 4 blocked", () => {
    expect(book).toHaveLength(33)
    expect(book.filter((c) => c.place === "spam")).toHaveLength(4)
    expect(book.filter((c) => c.place === "blocked")).toHaveLength(4)
  })
  it("gives everyone a photo, a note and 3–6 activity items", () => {
    for (const c of book) {
      expect(c.avatar).toMatch(/^\/images\/avatars\/.+\.webp$/)
      expect(c.note).not.toBe("")
      expect(c.activity.length).toBeGreaterThanOrEqual(3)
      expect(c.activity.length).toBeLessThanOrEqual(6)
    }
  })
  it("keeps the original details", () => {
    const alice = book.find((c) => c.id === "alice-johnson")!
    expect(alice.phone).toBe("+17534567890")
    expect(new Date(alice.addedAt).toDateString()).toBe("Mon Apr 29 2024")
    expect(alice.labels).toEqual(["customer"])
  })
})

describe("counts", () => {
  it("matches the folders and labels", () => {
    const { folders, labels } = sidebarCounts(book, EMPTY_FILTERS, DEFAULT_LABELS, now)
    expect(folders).toEqual({ all: 25, favourites: 7, spam: 4, blocked: 4 })
    expect(labels).toEqual({ lead: 7, partner: 6, customer: 10, vip: 7, freelancer: 4, supplier: 5 })
  })
  it("follow the status filter", () => {
    expect(sidebarCounts(book, f({ status: ["active"] }), DEFAULT_LABELS, now).folders.all).toBe(18)
  })
})

describe("filters", () => {
  it("combine folder, label, status and search", () => {
    expect(filterContacts(book, f({ label: "vip", status: ["active"] }), now).map((c) => c.firstName)).toEqual(
      expect.arrayContaining(["Aron", "Isabella", "Nora", "Samantha", "Sarah", "Sophia"])
    )
    expect(filterContacts(book, f({ folder: "spam", query: "rachel" }), now)).toHaveLength(1)
  })
  it("labels match any or all", () => {
    expect(filterContacts(book, f({ labels: ["lead", "vip"] }), now)).toHaveLength(13)
    expect(filterContacts(book, f({ labels: ["lead", "vip"], labelMatch: "all" }), now)).toHaveLength(1)
  })
  it("search reaches phones, cities, companies and notes", () => {
    const one = (q: string) => filterContacts(book, f({ query: q }), now).map((c) => c.id)
    expect(one("(753) 456")).toEqual(["alice-johnson"])
    expect(one("toronto")).toEqual(["victor-nguyen"])
    expect(one("lumen")).toEqual(["grace-hall"])
    expect(matchField(book.find((c) => c.id === "grace-hall")!, "roadmap")).toBe("note")
  })
  it("counts the popover's filters", () => {
    expect(refinementCount(f({ status: ["active", "prospect"], hasPhone: true }))).toBe(2)
  })
})

describe("sort and group", () => {
  it("groups by letter with A first", () => {
    const groups = groupContacts(sortContacts(filterContacts(book, EMPTY_FILTERS, now), { field: "name", dir: "asc" }), { field: "name", dir: "asc" })
    expect(groups[0]).toMatchObject({ key: "A" })
    expect(groups[0].items.map((c) => c.firstName)).toEqual(["Alice", "Aron"])
  })
  it("newest first for Recently added", () => {
    expect(sortContacts(book, { field: "added", dir: "asc" })[0].id).toBe("victor-nguyen")
  })
})

describe("formats", () => {
  it("formats phones for display", () => {
    expect(formatPhone("+17534567890")).toBe("+1 (753) 456-7890")
    expect(formatPhone("+442079460123")).toBe("+44 20 7946 0123")
    expect(formatPhone("")).toBe("")
  })
  it("parses quoted CSV", () => {
    expect(parseCsv('a,b\n"x, y","say ""hi"""\r\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"'],
    ])
    expect(parseCsv(SAMPLE_CSV)).toHaveLength(15)
  })
  it("round-trips CSV export", () => {
    const rows = parseCsv(toCsv(book.slice(0, 3), DEFAULT_LABELS))
    expect(rows[0][0]).toBe("First name")
    expect(rows[2]).toContain("Lead, Vip")
  })
  it("writes vCards", () => {
    const vcf = toVcf([book[0]], DEFAULT_LABELS)
    expect(vcf).toContain("FN:Alice Johnson")
    expect(vcf).toContain("TEL;TYPE=CELL:+17534567890")
    expect(vcf.trim().endsWith("END:VCARD")).toBe(true)
  })
})
