"use client"

/**
 * Turns: send a message, stream the answer (mock AI events → the store, batched), stop, regenerate into a new
 * branch, edit a question into a new branch. One AbortController per streaming answer.
 */
import { respond, type StreamEvent } from "@/lib/ai/mock"
import { titleFor } from "@/lib/ai/content"
import { clock, createChat, newId, patchMessage, putMessage, threadOf, updateChat, ws } from "./store"
import type { Attachment, Message, Mode, ResponseStyle } from "./types"

const running = new Map<string, AbortController>()

export const isRunning = (messageId: string) => running.has(messageId)

/** Stops one answer, or every answer in a chat. */
export function stop(target?: { messageId?: string; chatId?: string }) {
  for (const [id, ctrl] of running) {
    const m = ws.get().messages[id]
    if (!target || target.messageId === id || (target.chatId && m?.chatId === target.chatId)) ctrl.abort()
  }
}

function select(chatId: string, parentId: string | null, childId: string) {
  const chat = ws.get().chats[chatId]
  if (chat) updateChat(chatId, { selected: { ...chat.selected, [parentId ?? "root"]: childId } })
}

async function run(user: Message, opts: { model: string; mode: Mode | null; style: ResponseStyle; attempt?: number }) {
  const chatId = user.chatId
  const answer: Message = {
    id: newId("m"),
    chatId,
    role: "assistant",
    parentId: user.id,
    createdAt: clock(),
    content: "",
    status: "streaming",
    model: opts.model,
    mode: opts.mode,
    style: opts.style,
  }
  putMessage(answer)
  select(chatId, user.id, answer.id)
  const ctrl = new AbortController()
  running.set(answer.id, ctrl)

  // Tokens arrive every ~25 ms; the store (and IndexedDB) take them in batches.
  let buffer = ""
  let thinking = ""
  let timer: ReturnType<typeof setTimeout> | undefined
  const flush = () => {
    timer = undefined
    if (!buffer && !thinking) return
    const add = buffer
    const think = thinking
    buffer = ""
    thinking = ""
    patchMessage(answer.id, (m) => ({
      content: m.content + add,
      ...(think && { thinking: { seconds: m.thinking?.seconds ?? 0, summary: (m.thinking?.summary ?? "") + think, done: false } }),
    }))
  }
  const queue = () => (timer ??= setTimeout(flush, 40))

  const started = clock()
  try {
    const prompt = user.content
    for await (const e of respond({ prompt, mode: opts.mode, style: opts.style, model: opts.model, attempt: opts.attempt }, ctrl.signal) as AsyncGenerator<StreamEvent>) {
      if (e.type === "token") {
        buffer += e.delta
        queue()
      } else if (e.type === "thinking") {
        thinking += e.delta
        queue()
      } else {
        flush()
        if (e.type === "thinking-done") patchMessage(answer.id, (m) => ({ thinking: { summary: m.thinking?.summary ?? "", seconds: e.seconds, done: true } }))
        else if (e.type === "steps") patchMessage(answer.id, (m) => ({ research: { steps: e.steps, sources: m.research?.sources ?? [] } }))
        else if (e.type === "sources") patchMessage(answer.id, (m) => ({ research: { steps: m.research?.steps ?? [], sources: e.sources } }))
        else if (e.type === "progress") patchMessage(answer.id, { progress: e.value, images: e.images })
        else if (e.type === "error") {
          patchMessage(answer.id, { status: "error", error: e.message })
          return
        }
      }
    }
    clearTimeout(timer)
    flush()
    patchMessage(answer.id, { status: "done" })
  } catch (error) {
    clearTimeout(timer)
    flush()
    const stopped = (error as Error).name === "AbortError"
    patchMessage(answer.id, (m) => ({ status: stopped ? "stopped" : "error", error: stopped ? undefined : String(error), ...(m.thinking && !m.thinking.done && { thinking: { ...m.thinking, done: true, seconds: Math.max(1, Math.round((clock() - started) / 1000)) } }) }))
  } finally {
    running.delete(answer.id)
    const m = ws.get().messages[answer.id]
    const chat = ws.get().chats[chatId]
    if (chat && m) updateChat(chatId, { updatedAt: clock(), kind: chat.kind === "image" || opts.mode === "image" ? "image" : /```/.test(m.content) ? "code" : chat.kind })
    ws.set((s) => ({ usage: { ...s.usage, used: s.usage.used + 1 } }))
  }
}

export interface SendOptions {
  text: string
  attachments?: Attachment[]
  mode: Mode | null
  style: ResponseStyle
  model: string
}

/** Sends into an existing chat, after its last visible message. */
export function send(chatId: string, o: SendOptions) {
  const s = ws.get()
  const chat = s.chats[chatId]
  if (!chat) return
  const thread = threadOf(chat, s.messages)
  const last = thread[thread.length - 1]?.message
  if (last && running.has(last.id)) stop({ messageId: last.id })
  const user: Message = { id: newId("m"), chatId, role: "user", parentId: last?.id ?? null, createdAt: clock(), content: o.text, status: "done", attachments: o.attachments, mode: o.mode, style: o.style }
  putMessage(user)
  select(chatId, user.parentId, user.id)
  updateChat(chatId, { updatedAt: clock(), mode: o.mode, style: o.style, model: o.model })
  void run(user, o)
}

/** A new chat from the home composer, an idea card or the Prompt Library. Returns its id. */
export function startChat(o: SendOptions & { projectId?: string | null; temporary?: boolean }) {
  const chat = createChat({ title: titleFor(o.text), mode: o.mode, style: o.style, model: o.model, projectId: o.projectId, temporary: o.temporary })
  send(chat.id, o)
  return chat.id
}

/** Regenerate: a new answer to the same question (a branch), optionally with another model. */
export function regenerate(answerId: string, model?: string) {
  const s = ws.get()
  const answer = s.messages[answerId]
  const user = answer?.parentId ? s.messages[answer.parentId] : undefined
  if (!answer || !user) return
  const attempt = Object.values(s.messages).filter((m) => m.parentId === user.id).length
  const chat = s.chats[answer.chatId]
  void run(user, { model: model ?? answer.model ?? chat?.model ?? "", mode: answer.mode ?? null, style: answer.style ?? "default", attempt })
}

/** Edit a question: the new text becomes a sibling of the old one (a branch) and gets its own answer. */
export function editMessage(userId: string, text: string) {
  const s = ws.get()
  const old = s.messages[userId]
  const chat = old ? s.chats[old.chatId] : undefined
  if (!old || !chat) return
  stop({ chatId: chat.id })
  const user: Message = { ...old, id: newId("m"), content: text, createdAt: clock(), status: "done" }
  putMessage(user)
  select(chat.id, old.parentId, user.id)
  void run(user, { model: chat.model, mode: old.mode ?? null, style: old.style ?? chat.style })
}

/** Retry after an error: the failed answer is replaced by a fresh one. */
export function retry(answerId: string) {
  const s = ws.get()
  const answer = s.messages[answerId]
  const user = answer?.parentId ? s.messages[answer.parentId] : undefined
  if (!answer || !user) return
  ws.set((st) => {
    const messages = { ...st.messages }
    delete messages[answerId]
    return { messages }
  })
  void run(user, { model: answer.model ?? "", mode: answer.mode ?? null, style: answer.style ?? "default" })
}

/** Shows another branch at this fork. */
export function showBranch(chatId: string, parentId: string | null, childId: string) {
  select(chatId, parentId, childId)
}
