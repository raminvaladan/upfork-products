"use client"

/**
 * What the buttons, menus and shortcuts do: each runs a pure edit from store.ts, then shows a toast with Undo
 * (sonner). Deleting asks first in an AlertDialog, and a form with unsaved changes asks before it closes.
 */
import { toast } from "sonner"
import { ME } from "@/lib/contacts"
import { downloadText, fullName, slug, toCsv, toVcf } from "./logic"
import { book, clock, newId, ops, type BookData } from "./store"
import type { Contact, ContactDraft, Label, LabelColor } from "./types"

const byId = (id: string) => book.get().contacts.find((c) => c.id === id)

/** "Alice Johnson", or "3 contacts". */
function who(ids: string[]) {
  if (ids.length === 1) {
    const c = byId(ids[0])
    return c ? fullName(c) : "1 contact"
  }
  return `${ids.length} contacts`
}

/** Applies `fn`, then offers Undo (the whole book goes back as it was). */
function withUndo(message: string, fn: (d: BookData) => BookData, after?: () => void) {
  const before = book.snapshot()
  const ui = { activeId: book.get().activeId, selection: book.get().selection }
  book.apply(fn)
  after?.()
  toast(message, {
    action: {
      label: "Undo",
      onClick: () => {
        book.get().restore(before)
        book.ui(ui)
      },
    },
  })
}

function confirm(title: string, description: string, action: string, run: () => void, tone: "destructive" | "default" = "destructive") {
  book.ui({ confirm: { title, description, action, tone, onConfirm: run } })
}

/** Runs `fn` now, or after "Discard changes?" when a form is dirty. */
export function guard(fn: () => void) {
  if (!book.get().dirty) return fn()
  confirm(
    "Discard unsaved changes?",
    "Your edits to this contact haven't been saved.",
    "Discard",
    () => {
      book.ui({ dirty: false })
      fn()
    },
    "default"
  )
}

/** Drops ids that are gone or out of view from the selection. */
const keepSelection = (ids: string[]) => book.ui((s) => ({ selection: s.selection.filter((id) => !ids.includes(id)) }))

function log(id: string, kind: Contact["activity"][number]["kind"], text: string, detail?: string) {
  return ops.log(id, { id: newId("act"), kind, text, detail, at: clock(), actor: "me" })
}

export const commands = {
  open(id: string) {
    guard(() => book.ui({ activeId: id, editing: false, detailTab: "overview", detailOpen: true }))
  },
  close() {
    guard(() => book.ui({ activeId: null, editing: false, detailOpen: false }))
  },
  edit(id: string) {
    guard(() => book.ui({ activeId: id, editing: true, detailOpen: true }))
  },
  compose(defaults?: Partial<ContactDraft>) {
    guard(() => book.ui({ composing: { open: true, defaults }, navOpen: false }))
  },

  toggleFavourite(id: string) {
    const c = byId(id)
    if (!c) return
    withUndo(c.favourite ? `Removed ${fullName(c)} from Favourites` : `Added ${fullName(c)} to Favourites`, ops.favourite([id], !c.favourite))
  },
  favourite(ids: string[], on = true) {
    if (!ids.length) return
    withUndo(on ? `Added ${who(ids)} to Favourites` : `Removed ${who(ids)} from Favourites`, ops.favourite(ids, on))
  },
  spam(ids: string[]) {
    if (!ids.length) return
    withUndo(`Moved ${who(ids)} to Spam`, ops.place(ids, "spam"), () => keepSelection(ids))
  },
  notSpam(ids: string[]) {
    if (!ids.length) return
    withUndo(`Moved ${who(ids)} back to Contacts`, ops.place(ids, "contacts"), () => keepSelection(ids))
  },
  block(ids: string[]) {
    if (!ids.length) return
    withUndo(`Blocked ${who(ids)}`, ops.place(ids, "blocked"), () => keepSelection(ids))
  },
  unblock(ids: string[]) {
    if (!ids.length) return
    withUndo(`Unblocked ${who(ids)}`, ops.place(ids, "contacts"), () => keepSelection(ids))
  },
  remove(ids: string[]) {
    if (!ids.length) return
    const name = who(ids)
    confirm(
      ids.length === 1 ? `Delete ${name}?` : `Delete ${ids.length} contacts?`,
      ids.length === 1
        ? "Their details, notes and activity will be removed. You can undo right after."
        : `${ids.length} contacts, with their notes and activity, will be removed. You can undo right after.`,
      ids.length === 1 ? "Delete" : `Delete ${ids.length}`,
      () =>
        withUndo(`Deleted ${name}`, ops.remove(ids), () => {
          keepSelection(ids)
          const s = book.get()
          if (s.activeId && ids.includes(s.activeId)) book.ui({ activeId: null, editing: false, detailOpen: false, dirty: false })
        })
    )
  },
  addLabel(ids: string[], labelId: string) {
    const label = book.get().labels.find((l) => l.id === labelId)
    if (!ids.length || !label) return
    withUndo(`Label ${label.name} added to ${who(ids)}`, (d) => {
      let next = ops.addLabel(ids, labelId)(d)
      for (const id of ids) if (!d.contacts.find((c) => c.id === id)?.labels.includes(labelId)) next = log(id, "label", `Label ${label.name} added`)(next)
      return next
    })
  },
  removeLabel(ids: string[], labelId: string) {
    const label = book.get().labels.find((l) => l.id === labelId)
    if (!ids.length || !label) return
    withUndo(`Label ${label.name} removed from ${who(ids)}`, ops.removeLabel(ids, labelId))
  },

  /** Saves the Edit or New form. Returns the contact's id. */
  save(draft: ContactDraft, id?: string) {
    const clean = { ...draft, firstName: draft.firstName.trim(), lastName: draft.lastName.trim(), email: draft.email.trim().toLowerCase() }
    if (id) {
      const before = byId(id)
      withUndo(`Saved ${fullName(clean)}`, (d) => {
        let next = ops.update(id, clean)(d)
        for (const l of clean.labels) if (!before?.labels.includes(l)) next = log(id, "label", `Label ${d.labels.find((x) => x.id === l)?.name ?? l} added`)(next)
        return next
      })
      return id
    }
    const now = clock()
    const newIdValue = `${slug(fullName(clean)) || "contact"}-${now.toString(36)}`
    const contact: Contact = {
      ...clean,
      id: newIdValue,
      place: "contacts",
      addedAt: now,
      notes: clean.note ? [{ id: newId("note"), text: clean.note, at: now, author: "me" }] : [],
      activity: [{ id: newId("act"), kind: "created", text: "Contact created", at: now, actor: "me" }],
    }
    withUndo(`Added ${fullName(clean)}`, ops.create(contact))
    return newIdValue
  },

  async copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast(`${what} copied`)
    } catch {
      toast.error(`Couldn't copy the ${what.toLowerCase()}`)
    }
  },

  exportList(list: Contact[], format: "csv" | "vcf", what = "contacts") {
    if (!list.length) return toast("Nothing to export")
    const { labels } = book.get()
    const date = new Date(clock()).toISOString().slice(0, 10)
    if (format === "csv") downloadText(`${what}-${date}.csv`, toCsv(list, labels), "text/csv;charset=utf-8")
    else downloadText(`${list.length === 1 ? slug(fullName(list[0])) : `${what}-${date}`}.vcf`, toVcf(list, labels), "text/vcard;charset=utf-8")
    toast(`Exported ${list.length === 1 ? fullName(list[0]) : `${list.length} contacts`} as ${format === "csv" ? "CSV" : "vCard"}`)
  },

  async share(c: Contact) {
    const text = [fullName(c), c.jobTitle && c.company ? `${c.jobTitle}, ${c.company}` : c.company, c.email, c.phone].filter(Boolean).join("\n")
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: fullName(c), text })
        return
      } catch (error) {
        if ((error as Error).name === "AbortError") return
      }
    }
    commands.copy(text, "Contact card")
  },

  importMany(list: Contact[]) {
    if (!list.length) return
    withUndo(`Imported ${list.length} ${list.length === 1 ? "contact" : "contacts"}`, ops.createMany(list))
  },

  // Labels ---------------------------------------------------------------------------------------------------
  createLabel(name: string, color: LabelColor): Label {
    const base = slug(name) || "label"
    const taken = new Set(book.get().labels.map((l) => l.id))
    let id = base
    for (let i = 2; taken.has(id); i++) id = `${base}-${i}`
    const label = { id, name: name.trim(), color }
    book.apply(ops.createLabel(label))
    toast(`Label ${label.name} created`)
    return label
  },
  renameLabel(id: string, name: string) {
    const label = book.get().labels.find((l) => l.id === id)
    if (!label || !name.trim() || name.trim() === label.name) return
    withUndo(`Renamed ${label.name} to ${name.trim()}`, ops.renameLabel(id, name.trim()))
  },
  recolorLabel(id: string, color: LabelColor) {
    withUndo("Label colour changed", ops.recolorLabel(id, color))
  },
  deleteLabel(id: string) {
    const s = book.get()
    const label = s.labels.find((l) => l.id === id)
    if (!label) return
    const used = s.contacts.filter((c) => c.labels.includes(id)).length
    confirm(
      `Delete the label ${label.name}?`,
      used ? `It will be removed from ${used} ${used === 1 ? "contact" : "contacts"}. The contacts stay.` : "No contact uses it.",
      "Delete label",
      () =>
        withUndo(`Deleted the label ${label.name}`, ops.deleteLabel(id), () => {
          const f = book.get().filters
          if (f.label === id || f.labels.includes(id))
            book.ui({ filters: { ...f, label: f.label === id ? null : f.label, labels: f.labels.filter((l) => l !== id) } })
        })
    )
  },

  // Notes ----------------------------------------------------------------------------------------------------
  addNote(id: string, text: string) {
    const note = { id: newId("note"), text: text.trim(), at: clock(), author: "me" }
    if (!note.text) return
    book.apply((d) => log(id, "note", "Note added")(ops.update(id, { notes: [note, ...(byId(id)?.notes ?? [])] })(d)))
    toast("Note added")
  },
  editNote(id: string, noteId: string, text: string) {
    const c = byId(id)
    if (!c || !text.trim()) return
    const notes = c.notes.map((n) => (n.id === noteId ? { ...n, text: text.trim(), editedAt: clock() } : n))
    const first = notes[notes.length - 1]
    book.apply(ops.update(id, { notes, ...(first?.id === noteId && { note: first.text }) }))
    toast("Note saved")
  },
  deleteNote(id: string, noteId: string) {
    const c = byId(id)
    if (!c) return
    const notes = c.notes.filter((n) => n.id !== noteId)
    const removedFirst = c.notes[c.notes.length - 1]?.id === noteId
    withUndo("Note deleted", ops.update(id, { notes, ...(removedFirst && { note: notes[notes.length - 1]?.text ?? "" }) }))
  },
}

export const me = ME
