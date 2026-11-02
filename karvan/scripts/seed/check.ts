import { demoToday } from "../../src/lib/clock"
import { buildDb } from "../../src/lib/mock/db"

import { checkInvariants } from "./invariants"
import { printVolumes } from "./volumes"

/** `pnpm seed:check [day]`: the §11 volumes, then every number against every other. */
const day = process.argv[2] ?? demoToday()

void printVolumes(day).then(() => {
  const problems = checkInvariants(buildDb(day))
  console.log(problems.length === 0 ? "Every number agrees." : `\n${problems.length} problem(s):\n${problems.slice(0, 40).join("\n")}`)
  if (problems.length > 0) process.exit(1)
})
