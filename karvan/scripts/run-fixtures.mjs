#!/usr/bin/env node
// `pnpm test:fixtures`: builds the pages named *.fixture.tsx into .next-fixtures, runs the browser tests against them, and leaves
// no server behind. The production build is untouched: `next build` without KARVAN_FIXTURES has no such routes (DECISIONS P2a.8).
import { execSync, spawnSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"

// The fixture build shows the Demo Navigator; the plain build doesn't, and tests/e2e proves that.
const env = { ...process.env, KARVAN_FIXTURES: "1", NEXT_PUBLIC_DEMO_MODE: "true" }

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
  if (!process.argv.includes("--no-build")) {
    const build = spawnSync("pnpm exec next build", { env, stdio: "inherit", shell: true })
    if (build.status !== 0) process.exit(build.status ?? 1)
  }
  const extra = process.argv.slice(2).filter((arg) => arg !== "--no-build").join(" ")
  const run = spawnSync(`pnpm exec playwright test --config playwright.fixtures.config.ts ${extra}`, { env, stdio: "inherit", shell: true })
  status = run.status ?? 1
} finally {
  writeFileSync("tsconfig.json", tsconfig)
  stopServer()
}
process.exit(status)
