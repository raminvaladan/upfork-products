#!/usr/bin/env node
// `pnpm test:fixtures`: builds the pages named *.fixture.tsx into .next-fixtures, runs the browser tests against them, and leaves
// no server behind. The production build is untouched: `next build` without KARVAN_FIXTURES has no such routes (DECISIONS P2a.8).
import { execSync, spawnSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"

// The fixture build shows the Demo Navigator; the plain build doesn't, and tests/e2e proves that.
const env = { ...process.env, KARVAN_FIXTURES: "1", NEXT_PUBLIC_DEMO_MODE: "true" }

// The whole run lives on one day. The demo's day flips at the operator's midnight, 21:00 UTC (src/lib/clock.ts). A run that crosses it has static
// pages from one day and a browser on the next, and the book moves under the tests (docs/LESSONS.md, P4c.25). NEXT_PUBLIC_ is inlined by the build, so
// it's set for the build, and the file carries the same day to a `--no-build` run and to playwright.fixtures.config.ts. What a page from an earlier
// day does is tested on the plain build, where the day can move: tests/e2e/earlier-day.spec.ts.
const FROZEN_DAY = ".next-fixtures/karvan-frozen-day"
const building = !process.argv.includes("--no-build")
const operatorToday = () => new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10)
if (!building && !existsSync(FROZEN_DAY)) {
  console.error("No frozen fixture build on disk: run this without --no-build.")
  process.exit(1)
}
env.NEXT_PUBLIC_DEMO_TODAY = building ? (process.env.NEXT_PUBLIC_DEMO_TODAY || operatorToday()) : readFileSync(FROZEN_DAY, "utf8").trim()
console.log(`The fixture build's day: ${env.NEXT_PUBLIC_DEMO_TODAY}`)

/** Next rewrites tsconfig.json to include a custom distDir's types; that belongs to this build only. */
const tsconfig = readFileSync("tsconfig.json", "utf8")

function stopServer() {
  // By command line and by port: a port listing can miss a live server on this machine (docs/LESSONS.md, P1.5). A full path,
  // because Git Bash's PATH may not have powershell on it, and then this fails without a word.
  try {
    execSync(
      `"${process.env.SystemRoot}/System32/WindowsPowerShell/v1.0/powershell.exe" -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"Name='node.exe'\\" | Where-Object { $_.CommandLine -match 'next' -and $_.CommandLine -match '6602' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Get-NetTCPConnection -LocalPort 6602 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"`,
      { stdio: "ignore" },
    )
  } catch {
    // Nothing to stop, or not Windows.
  }
}

let status = 1
try {
  stopServer()
  if (building) {
    const build = spawnSync("pnpm exec next build", { env, stdio: "inherit", shell: true })
    if (build.status !== 0) process.exit(build.status ?? 1)
    writeFileSync(FROZEN_DAY, env.NEXT_PUBLIC_DEMO_TODAY)
  }
  const extra = process.argv.slice(2).filter((arg) => arg !== "--no-build").join(" ")
  const run = spawnSync(`pnpm exec playwright test --config playwright.fixtures.config.ts ${extra}`, { env, stdio: "inherit", shell: true })
  status = run.status ?? 1
} finally {
  writeFileSync("tsconfig.json", tsconfig)
  stopServer()
}
process.exit(status)
