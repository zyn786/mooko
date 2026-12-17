#!/usr/bin/env node
// Site-spec coverage check: every page and route handler in docs/site-spec/routes.json must have
// a spec file with a status and the 15 template sections, in order. Exits 1 while any is missing.
// Usage: node scripts/spec-coverage.mjs [--quiet]
import { existsSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const quiet = process.argv.includes("--quiet")

const SECTIONS = [
  "Identity",
  "Purpose and journey",
  "Layout",
  "Style",
  "Copy",
  "Controls",
  "Forms",
  "States",
  "Data in",
  "Data out and side effects",
  "Roles",
  "Accessibility",
  "Performance",
  "Tests",
  "Known issues and open questions",
]
const STATUS = /^\*\*Status:\*\*\s*(complete|partial|not rendered)\b/m

const inventory = JSON.parse(readFileSync(join(ROOT, "docs/site-spec/routes.json"), "utf8"))
const documented = inventory.routes.filter((r) => r.spec)
const problems = []
const counts = { complete: 0, partial: 0, "not rendered": 0 }

// Several routes may share one spec file (a handler documented with its page): check each file once.
const byFile = new Map()
for (const r of documented) byFile.set(r.spec, [...(byFile.get(r.spec) ?? []), r.path])

for (const [spec, paths] of byFile) {
  const label = `${paths.join(", ")} → ${spec}`
  const file = join(ROOT, spec)
  if (!existsSync(file)) {
    problems.push(`missing file: ${label}`)
    continue
  }
  const text = readFileSync(file, "utf8")
  const status = text.match(STATUS)?.[1]
  if (!status) problems.push(`no status line ("**Status:** complete|partial|not rendered"): ${label}`)
  else counts[status]++
  let from = 0
  for (const [i, name] of SECTIONS.entries()) {
    const heading = new RegExp(`^## ${i + 1}\\. ${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "m")
    const at = text.slice(from).search(heading)
    if (at < 0) {
      problems.push(`missing or out-of-order section "## ${i + 1}. ${name}": ${label}`)
      break
    }
    from += at + 1
  }
}

const total = byFile.size
const ok = total - new Set(problems.map((p) => p.split("→ ").pop())).size
console.log(`spec coverage: ${ok}/${total} spec files pass (routes documented: ${documented.length})`)
console.log(`status: complete ${counts.complete}, partial ${counts.partial}, not rendered ${counts["not rendered"]}`)
if (problems.length) {
  if (!quiet) for (const p of problems) console.log(`  - ${p}`)
  process.exit(1)
}
