/// <reference lib="webworker" />
import { optimize, type OptInput } from "./optimize"

// Runs the optimiser off the main thread so the planner stays responsive.
self.onmessage = (e: MessageEvent<{ input: OptInput; current: string[] }>) => {
  const res = optimize(e.data.input, e.data.current)
  ;(self as unknown as Worker).postMessage(res)
}
