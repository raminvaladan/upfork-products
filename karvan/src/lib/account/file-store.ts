/**
 * The vault's files (§9.8), kept in this browser's IndexedDB (`karvan-files`) and nowhere else: nothing is uploaded, and the vault page
 * says so (DECISIONS P6b.6). A document's row holds the file's name, size and type; the bytes are here, under the document's id. With
 * storage blocked (a private window, a policy) the files live in memory for this page view, and the page says that instead.
 */

const DB_NAME = "karvan-files"
const STORE = "files"
/** P6a.11's limit for an attachment, the same for a scan: 5 MB. */
export const FILE_LIMIT_BYTES = 5 * 1024 * 1024
/** A size in MB with one decimal, for the 5 MB limit's words. */
export const mb = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10
export const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"]

const memory = new Map<string, Blob>()
let opened: Promise<IDBDatabase | null> | null = null

function open(): Promise<IDBDatabase | null> {
  opened ??= new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
      request.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return opened
}

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return open().then(
    (db) =>
      new Promise((resolve) => {
        if (!db) return resolve(undefined)
        try {
          const request = work(db.transaction(STORE, mode).objectStore(STORE))
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => resolve(undefined)
        } catch {
          resolve(undefined)
        }
      }),
  )
}

/** Whether files survive a reload here; false shows the page's "only for this visit" sentence. */
export const filesPersist = () => open().then((db) => db !== null)

/** Told when a file lands, so a card drawn from the row before the bytes were stored looks again. */
export const FILES_EVENT = "karvan:files"

export async function putFile(id: string, file: Blob) {
  memory.set(id, file)
  await run("readwrite", (store) => store.put(file, id))
  if (typeof window !== "undefined") window.dispatchEvent(new Event(FILES_EVENT))
}
export async function getFile(id: string): Promise<Blob | null> {
  return memory.get(id) ?? (await run<Blob>("readonly", (store) => store.get(id) as IDBRequest<Blob>)) ?? null
}
export async function removeFile(id: string) {
  memory.delete(id)
  await run("readwrite", (store) => store.delete(id))
}
/** "Delete account" and "Reset demo data" take every file this browser kept. */
export async function clearFiles() {
  memory.clear()
  await run("readwrite", (store) => store.clear())
}
