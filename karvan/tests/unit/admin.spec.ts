import { expect, test } from "@playwright/test"

import "../../src/lib/mock/runtime"
import { boundsOf } from "../../src/components/admin/dashboard/geo"
import { isDefaultLayout, moveWidget, WIDGET_IDS, WIDGETS } from "../../src/components/admin/dashboard/registry"
import { CONSOLE_NAV, consoleNavRoutes } from "../../src/components/admin/shell/nav"
import { SHORTCUTS } from "../../src/components/admin/shell/shortcuts"
import { buildCsv } from "../../src/components/data-table/csv"
import { diffValues } from "../../src/components/forms/diff"
import { SEARCH_ROUTE, searchConsole } from "../../src/lib/admin/search"
import { readOverlay, resetOverlay } from "../../src/lib/api/overlay-store"
import { demoToday, instantOn } from "../../src/lib/clock"
import { live } from "../../src/lib/mock/runtime"
import { decideRefund } from "../../src/lib/mock/mutations"
import { consoleBadges, searchIndex, staffInbox } from "../../src/lib/mock/selectors/console"
import { actionCenter, kpis, previousRange, recentActivity } from "../../src/lib/mock/selectors/dashboard"
import { routeById, ROUTES } from "../../src/config/routes"
import { periodOf, previousOf } from "../../src/stores/console"

/** P7a's console: the shell's counts agree with the dashboard's, the table's CSV, ⌘K's matching, the allowance and the kit's helpers. */

const STAFF = "stf-daniel-rezaei"

test.describe("one book, one count", () => {
  test.beforeEach(() => resetOverlay())

  test("the sidebar's refunds badge, the action center and the inbox's decisions are the same list, and approving one drops all three", () => {
    const db = live()
    const pending = actionCenter(db).pendingRefunds.length
    expect(pending).toBeGreaterThan(0)
    expect(consoleBadges(db).refunds).toBe(pending)
    expect(staffInbox(db, STAFF).decisions.length).toBe(pending)
    const first = actionCenter(db).pendingRefunds[0]
    if (!first) throw new Error("no refund")
    decideRefund(db, first.id, "completed", STAFF)
    const after = live()
    expect(actionCenter(after).pendingRefunds.length).toBe(pending - 1)
    expect(consoleBadges(after).refunds).toBe(pending - 1)
    expect(staffInbox(after, STAFF).decisions.map((item) => item.refund.id)).not.toContain(first.id)
    // The row itself: what the traveler's tracker (P6b) and P7e's queue read.
    const row = after.refunds.find((refund) => refund.id === first.id)
    expect(row?.status).toBe("completed")
    expect(row?.processedBy).toBe(STAFF)
    expect(readOverlay().collections.refunds?.patched[first.id]).toMatchObject({ status: "completed" })
  })

  test("the context's periods are the selectors' own: the period before is as long and ends the day before", () => {
    const today = demoToday()
    for (const preset of ["7d", "30d", "90d", "12m"] as const) {
      const period = periodOf({ preset }, today)
      expect(period.to).toBe(today)
      expect(previousOf(period)).toEqual(previousRange(period))
    }
    expect(periodOf({ preset: "custom", from: "2026-03-10", to: "2026-03-01" }, today)).toEqual({ from: "2026-03-01", to: "2026-03-10" })
    const db = live()
    const period = periodOf({ preset: "30d" }, today)
    for (const kpi of kpis(db, period)) {
      if (kpi.previous !== 0) expect(kpi.delta).toBeCloseTo((kpi.value - kpi.previous) / kpi.previous, 10)
    }
  })

  test("recent activity is newest first and holds nothing later than now, though the seed has some of today still ahead at 09:00", () => {
    const db = live()
    const morning = instantOn(demoToday(), 9)
    expect(db.audit.some((event) => event.createdAt > morning)).toBe(true)
    const shown = recentActivity(db, 500, morning)
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.every(({ event }) => event.createdAt <= morning)).toBe(true)
    expect(shown.map(({ event }) => event.createdAt)).toEqual([...shown.map(({ event }) => event.createdAt)].sort().reverse())
  })
})

test.describe("⌘K", () => {
  const index = searchIndex(live())

  test("finds a booking by its reference, a customer by an English and a Persian name, a tour and an invoice", () => {
    const db = live()
    const booking = db.bookings[5]
    const invoice = db.invoices[7]
    const sara = db.customers.find((customer) => customer.id === "cus-sara-ahmadi")
    if (!booking || !invoice || !sara) throw new Error("seed")
    expect(searchConsole(index, booking.id.toLowerCase(), ["booking"], 5).hits[0]?.id).toBe(booking.id)
    expect(searchConsole(index, booking.id.replace("-", ""), ["booking"], 5).hits[0]?.id).toBe(booking.id)
    expect(searchConsole(index, "sara ahmadi", ["customer"], 5).hits.map((hit) => hit.id)).toContain("cus-sara-ahmadi")
    expect(searchConsole(index, sara.name.fa, ["customer"], 5).hits.map((hit) => hit.id)).toContain("cus-sara-ahmadi")
    // An Arabic keyboard's ي finds the Persian ی.
    expect(searchConsole(index, sara.name.fa.replaceAll("ی", "ي"), ["customer"], 5).hits.map((hit) => hit.id)).toContain("cus-sara-ahmadi")
    expect(searchConsole(index, "kyoto", ["tour"], 5).hits.length).toBeGreaterThan(0)
    expect(searchConsole(index, invoice.id, ["invoice"], 5).hits[0]?.id).toBe(invoice.id)
    expect(searchConsole(index, "", null, 5).hits).toEqual([])
  })

  test("shows no e-mail, opens records by id, and caps each kind while counting them all", () => {
    for (const entry of index) {
      expect(`${entry.title.en} ${entry.title.fa} ${entry.detail.en} ${entry.detail.fa}`).not.toMatch(/@/)
      expect(SEARCH_ROUTE[entry.kind].route in Object.fromEntries(ROUTES.map((route) => [route.id, 1]))).toBe(true)
    }
    const all = searchConsole(index, "a", null, 5)
    for (const kind of ["booking", "customer", "tour", "invoice"] as const) expect(all.hits.filter((hit) => hit.kind === kind).length).toBeLessThanOrEqual(5)
    expect(all.totals.booking).toBeGreaterThan(5)
  })
})

test.describe("the CSV (DECISIONS P7a.6)", () => {
  test("is UTF-8 with a byte-order mark, CRLF, quoted where it must be, machine-readable numbers, and never a formula", () => {
    const rows = [
      { name: "سارا احمدی", total: 123456, start: "2026-11-07", note: '=HYPERLINK("x")', count: 3 },
      { name: 'Alex "AJ", Morgan', total: 5, start: "۲۰۲۶-۱۱-۰۸", note: "-2", count: -1 },
    ]
    const text = buildCsv(
      [
        { header: "Customer", kind: "text", value: (row: (typeof rows)[number]) => row.name },
        { header: "Total", kind: "money", currency: "USD", value: (row) => row.total },
        { header: "Starts", kind: "date", value: (row) => row.start },
        { header: "Note", kind: "text", value: (row) => row.note },
        { header: "Seats", kind: "number", value: (row) => row.count },
      ],
      rows,
    )
    expect(text.charCodeAt(0)).toBe(0xfeff)
    const lines = text.slice(1).split("\r\n")
    expect(lines).toEqual(["Customer,Total (USD),Starts,Note,Seats", 'سارا احمدی,1234.56,2026-11-07,"\'=HYPERLINK(""x"")",3', '"Alex ""AJ"", Morgan",0.05,2026-11-08,\'-2,-1', ""])
  })
})

test.describe("links to later pages (DECISIONS P7a.1)", () => {
  test("every console target is a registry route: built ones are pages, the rest are still planned and in a later phase", () => {
    const targets = [...consoleNavRoutes(), ...SHORTCUTS.flatMap((shortcut) => (shortcut.route ? [routeById(shortcut.route)] : [])), ...WIDGET_IDS.flatMap((id) => (WIDGETS[id].report ? [routeById(WIDGETS[id].report.route)] : [])), ...Object.values(SEARCH_ROUTE).map((item) => routeById(item.route))]
    expect(targets.length).toBeGreaterThan(60)
    for (const route of targets) {
      expect(route.access).toBe("admin")
      expect(route.kind === "page" || route.kind === "redirect").toBe(true)
      if (route.status === "planned") expect(route.phase).toMatch(/^P7[b-g]$/)
    }
    expect(routeById("admin.dashboard").status).toBe("built")
    // Every §10.2 page is in the sidebar (the dynamic detail pages open from their lists).
    const listed = new Set(consoleNavRoutes().map((route) => route.id))
    for (const route of ROUTES.filter((item) => item.access === "admin" && item.params.length === 0)) expect(listed.has(route.id), route.id).toBe(true)
    expect(CONSOLE_NAV.map((group) => group.id)).toEqual(["overview", "operations", "catalog", "customers", "partners", "marketing", "finance", "content", "settings"])
  })
})

test.describe("the kit's helpers", () => {
  test("the map's bounds go the short way round across the Pacific", () => {
    const [[west], [east]] = boundsOf([{ lat: 35, lng: 139 }, { lat: -13, lng: -72 }, { lat: 21, lng: -157 }])
    expect(west).toBeGreaterThan(100)
    expect(east).toBeGreaterThan(180)
    const [[w2], [e2]] = boundsOf([{ lat: 41, lng: 29 }, { lat: 35, lng: 51 }])
    expect(w2).toBeLessThan(30)
    expect(e2).toBeLessThan(60)
  })

  test("a widget moves one place and stays in the order; the default layout is known", () => {
    const layout = { order: [...WIDGET_IDS], hidden: [] }
    expect(isDefaultLayout(layout)).toBe(true)
    const moved = moveWidget(layout, "pipeline", 1)
    expect(moved.order.indexOf("pipeline")).toBe(layout.order.indexOf("pipeline") + 1)
    expect(isDefaultLayout(moved)).toBe(false)
    expect(moveWidget(layout, "kpis", -1)).toBe(layout)
  })

  test("a diff lists only what changed, in the form's order", () => {
    const changes = diffValues({ name: "Kamogawa", email: "a@example.com", city: "Kyoto" }, { name: "Kamogawa Stays", email: "a@example.com", city: "Kyoto" }, (path) => path.toUpperCase())
    expect(changes).toEqual([{ path: "name", label: "NAME", before: "Kamogawa", after: "Kamogawa Stays" }])
  })
})
