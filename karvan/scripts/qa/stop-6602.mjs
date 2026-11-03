#!/usr/bin/env node
/** Stops whatever serves :6602, by command line and by port: a port listing can miss a live server on this machine (docs/LESSONS.md, P1.5). Windows only; elsewhere it does nothing. */
import { execSync } from "node:child_process"

try {
  execSync(
    `"${process.env.SystemRoot}/System32/WindowsPowerShell/v1.0/powershell.exe" -NoProfile -Command "Get-CimInstance Win32_Process -Filter \\"Name='node.exe'\\" | Where-Object { $_.CommandLine -match 'next' -and $_.CommandLine -match '6602' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Get-NetTCPConnection -LocalPort 6602 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"`,
    { stdio: "ignore" },
  )
} catch {
  // Nothing to stop.
}
