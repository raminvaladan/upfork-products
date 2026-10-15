import { describe, expect, it } from "vitest"
import { attachmentKind, dateGroup, fileSize, htmlToText, initials, isEmail, relativeTime, snippet } from "../format"
import { parseBody } from "../message-card"
import { snoozePresets } from "../snooze-menu"

const now = new Date("2026-10-15T12:00:00")
const at = (iso: string) => new Date(iso).toISOString()

describe("dates", () => {
  it("reads like a mail client", () => {
    expect(relativeTime(at("2026-10-15T11:59:40"), now)).toBe("Just now")
    expect(relativeTime(at("2026-10-15T11:48:00"), now)).toBe("12 minutes ago")
    expect(relativeTime(at("2026-10-15T10:00:00"), now)).toBe("2 hours ago")
    expect(relativeTime(at("2026-10-14T23:30:00"), now)).toBe("Yesterday")
    expect(relativeTime(at("2026-10-12T09:00:00"), now)).toBe("Oct 12")
    expect(relativeTime(at("2025-12-30T09:00:00"), now)).toBe("Dec 30, 2025")
  })

  it("groups by calendar day", () => {
    expect(dateGroup(at("2026-10-15T00:10:00"), now)).toBe("Today")
    expect(dateGroup(at("2026-10-14T23:59:00"), now)).toBe("Yesterday")
    expect(dateGroup(at("2026-10-09T12:00:00"), now)).toBe("This week")
    expect(dateGroup(at("2026-10-08T12:00:00"), now)).toBe("Earlier")
  })

  it("offers snooze times in the future, Monday next week included", () => {
    const presets = snoozePresets(now)
    expect(presets.map((p) => p.id)).toEqual(["later", "tomorrow", "weekend", "week"])
    for (const p of presets) expect(p.date.getTime()).toBeGreaterThan(now.getTime())
    expect(presets.find((p) => p.id === "week")!.date.getDay()).toBe(1)
  })
})

describe("text", () => {
  it("validates addresses", () => {
    expect(isEmail("sarah.johnson@example.com")).toBe(true)
    expect(isEmail("nobody@")).toBe(false)
    expect(isEmail("two words@example.com")).toBe(false)
  })

  it("sizes, kinds and initials", () => {
    expect(fileSize(412_000)).toBe("412 KB")
    expect(fileSize(1_872_000)).toBe("1.9 MB")
    expect(attachmentKind("Budget.PDF")).toBe("pdf")
    expect(attachmentKind("shot", "image/png")).toBe("image")
    expect(initials("Sarah Johnson")).toBe("SJ")
    expect(initials("ProCircle")).toBe("PR")
  })

  it("turns editor HTML into text and skips quotes in snippets", () => {
    expect(htmlToText("<p>Hi&nbsp;there</p><ul><li><p>One</p></li></ul>")).toBe("Hi there\nOne")
    expect(snippet("> quoted\n\nHello\nworld")).toBe("Hello world")
  })

  it("parses paragraphs, lists and quotes", () => {
    const blocks = parseBody("Hi John,\n\nPoints:\n1. First\n2. Second\n\n- A\n- B\n\n> old line\n> older line\nThanks")
    expect(blocks.map((b) => b.kind)).toEqual(["p", "p", "ol", "ul", "quote", "p"])
    expect(blocks[2]).toMatchObject({ items: ["First", "Second"], start: 1 })
    expect(blocks[4]).toMatchObject({ lines: ["old line", "older line"] })
  })
})
