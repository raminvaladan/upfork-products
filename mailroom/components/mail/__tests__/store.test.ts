import { describe, expect, it } from "vitest"
import { createMailData } from "../data"
import { folderCounts, groupThreads, labelCounts, matchRanges, previewFor, queryTerms, sortThreads, viewThreads } from "../selectors"
import { applyPatch, createMailStore, patches, restoreSnapshot } from "../store"

const now = new Date("2026-10-15T12:00:00")
const fresh = () => createMailStore(createMailData(now))

describe("demo data", () => {
  it("matches the brief's mailbox", () => {
    const { threads } = createMailData(now)
    expect(folderCounts(threads)).toMatchObject({ inbox: 10, drafts: 1, sent: 2, spam: 2, trash: 1, archive: 2, snoozed: 0 })
  })

  it("counts labels outside Spam and Trash", () => {
    const counts = labelCounts(createMailData(now).threads)
    expect(counts).toMatchObject({ social: 3, updates: 5, forums: 2, shopping: 1, promotions: 2 })
  })

  it("gives every person a photo and every org an icon", () => {
    const { people, me } = createMailData(now)
    for (const p of [me, ...people]) {
      if (p.kind === "person") expect(p.avatar).toMatch(/^\/images\/avatars\/[a-z-]+\.webp$/)
      else expect(p.icon).toBeTruthy()
    }
  })
})

describe("thread operations", () => {
  it("moves and puts back exactly where it was", () => {
    const { threads } = createMailData(now)
    const { threads: moved, snapshot } = applyPatch(threads, ["code-review"], patches.move("archive"))
    expect(moved.find((t) => t.id === "code-review")?.folder).toBe("archive")
    expect(restoreSnapshot(moved, snapshot)).toEqual(threads)
  })

  it("re-inserts deleted threads at their old index", () => {
    const { threads } = createMailData(now)
    const ids = ["team-lunch", "summer-sale"]
    const { threads: left, snapshot } = applyPatch(threads, ids, patches.remove())
    expect(left).toHaveLength(threads.length - 2)
    expect(restoreSnapshot(left, snapshot).map((t) => t.id)).toEqual(threads.map((t) => t.id))
  })

  it("adds and removes a label without duplicates", () => {
    const { threads } = createMailData(now)
    const add = applyPatch(threads, ["profile-views"], patches.toggleLabel("social", true)).threads
    expect(add.find((t) => t.id === "profile-views")?.labels).toEqual(["social", "updates"])
    const off = applyPatch(add, ["profile-views"], patches.toggleLabel("social", false)).threads
    expect(off.find((t) => t.id === "profile-views")?.labels).toEqual(["updates"])
  })
})

describe("store", () => {
  it("undoes a change", () => {
    const store = fresh()
    const undo = store.getState().actions.change(["code-review"], patches.move("trash"))
    expect(folderCounts(store.getState().threads).trash).toBe(2)
    undo()
    expect(folderCounts(store.getState().threads).trash).toBe(1)
  })

  it("sends, replacing the draft it came from, and undoes the send", () => {
    const store = fresh()
    const { actions } = store.getState()
    const draftId = actions.saveDraft({
      to: ["sofia.romano@example.com"],
      cc: [],
      bcc: [],
      subject: "Hello",
      html: "<p>Hi</p>",
      attachments: [],
    })
    expect(folderCounts(store.getState().threads).drafts).toBe(2)
    const { undo } = actions.send(store.getState().threads.find((t) => t.id === draftId)!.draft!, draftId)
    expect(folderCounts(store.getState().threads)).toMatchObject({ drafts: 1, sent: 3 })
    undo()
    expect(folderCounts(store.getState().threads)).toMatchObject({ drafts: 2, sent: 2 })
  })

  it("adds a reply to the thread, to the last sender", () => {
    const store = fresh()
    store.getState().actions.reply("code-review", "reply", "<p>On it</p>")
    const thread = store.getState().threads.find((t) => t.id === "code-review")!
    const last = thread.messages[thread.messages.length - 1]
    expect(last.from).toBe("john-doe")
    expect(last.to).toEqual(["david-park"])
    expect(last.text).toBe("On it")
  })

  it("brings snoozed threads back to the Inbox, unread", () => {
    const store = fresh()
    const { actions } = store.getState()
    actions.change(["budget-approval"], patches.snooze(new Date(now.getTime() + 60_000)))
    expect(actions.wakeSnoozed(now)).toEqual([])
    expect(actions.wakeSnoozed(new Date(now.getTime() + 120_000))).toEqual(["budget-approval"])
    const thread = store.getState().threads.find((t) => t.id === "budget-approval")!
    expect(thread).toMatchObject({ folder: "inbox", unread: true, snoozedUntil: undefined })
  })

  it("makes unique label ids", () => {
    const store = fresh()
    expect(store.getState().actions.addLabel("Social", "pink").id).toBe("social-2")
  })
})

describe("views", () => {
  it("searches sender, subject and body", () => {
    const { threads, people, me } = createMailData(now)
    const byId = Object.fromEntries([me, ...people].map((p) => [p.id, p]))
    const view = { folder: "inbox" as const, label: null, tab: "all" as const, query: "budget", sort: "newest" as const }
    expect(viewThreads(threads, view, byId).map((t) => t.id)).toEqual(["q4-campaign-review", "budget-approval"])
    // "david" is David Park's own thread, and Michael's mentions him in the body.
    expect(viewThreads(threads, { ...view, query: "david" }, byId).map((t) => t.id)).toEqual(["project-timeline", "code-review"])
  })

  it("groups by day when sorted by date and by unread when unread first", () => {
    const { threads } = createMailData(now)
    const inbox = threads.filter((t) => t.folder === "inbox")
    expect(groupThreads(inbox, "default", now)).toHaveLength(1)
    expect(groupThreads(sortThreads(inbox, "newest"), "newest", now).map((g) => g.title)).toEqual([
      "Today",
      "Yesterday",
      "This week",
      "Earlier",
    ])
    expect(groupThreads(sortThreads(inbox, "oldest"), "oldest", now).map((g) => g.title)).toEqual([
      "Earlier",
      "This week",
      "Yesterday",
      "Today",
    ])
    expect(groupThreads(sortThreads(inbox, "unread"), "unread", now).map((g) => g.title)).toEqual(["Unread", "Everything else"])
  })

  it("marks merged, case-insensitive matches", () => {
    expect(matchRanges("Budget approval: the budget", queryTerms("BUDGET"))).toEqual([
      [0, 6],
      [21, 27],
    ])
    expect(matchRanges("abcdef", ["abc", "bcd"])).toEqual([[0, 4]])
  })

  it("previews the part of the body that matches", () => {
    const { threads } = createMailData(now)
    const q4 = threads.find((t) => t.id === "q4-campaign-review")!
    expect(previewFor(q4, ["table"])).toContain("table")
  })
})
