"use client"

import { optimize, type OptInput, type OptResult } from "./optimize"

/** Optimises in a Web Worker when available, on the main thread otherwise. */
export function runOptimize(input: OptInput, current: string[]): Promise<OptResult> {
  if (typeof Worker === "undefined") return Promise.resolve(optimize(input, current))
  return new Promise((resolve) => {
    try {
      const w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })
      const timer = setTimeout(() => {
        w.terminate()
        resolve(optimize(input, current))
      }, 4000)
      w.onmessage = (e: MessageEvent<OptResult>) => {
        clearTimeout(timer)
        w.terminate()
        resolve(e.data)
      }
      w.onerror = () => {
        clearTimeout(timer)
        w.terminate()
        resolve(optimize(input, current))
      }
      w.postMessage({ input, current })
    } catch {
      resolve(optimize(input, current))
    }
  })
}
