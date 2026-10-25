import { generateDb } from "../lib/data/seed/generate"
import { resolveDemoNow } from "../lib/data/time"
const { now } = resolveDemoNow(Date.now())
for (let i = 0; i < 3; i++) { const t0 = performance.now(); generateDb(now); console.log("run", i, (performance.now() - t0).toFixed(0), "ms") }
