#!/usr/bin/env node
// Script names the brief fixes (§6, §16) whose implementation belongs to a later phase (docs/PHASES.md).
const [name, phase] = process.argv.slice(2)
console.error(`${name} is built in phase ${phase} (docs/PHASES.md).`)
process.exit(1)
