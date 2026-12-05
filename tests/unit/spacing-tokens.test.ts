import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { describe, expect, it } from "vitest"

/**
 * Design lint: spacing must come from Tailwind's spacing scale (p-4, gap-3, -bottom-8 ...).
 * Fails on arbitrary spacing written as a raw length, e.g. `mt-[13px]`, `gap-[0.4rem]`, `p-[2em]`.
 * Allowed: percentages, calc()/max()/min()/env() (safe-area insets, centring) and the listed
 * deliberate exceptions.
 */
const SPACING =
  /(?<![\w-])-?(?:[a-z0-9]+:)*-?(?:p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|gap|gap-x|gap-y|space-x|space-y|inset|inset-x|inset-y|top|bottom|left|right|start|end|scroll-m[trblxy]?|scroll-p[trblxy]?)-\[([^\]]+)\]/g
const RAW_LENGTH = /^-?\d*\.?\d+(px|rem|em)$/
const EXCEPTIONS = new Set([
  "src/components/honeypot.tsx::-left-[9999px]", // bot trap: off-screen on purpose, not layout spacing
  // Bottom tab bar is fixed-size like native tab bars, so 5 tabs still fit at 200% text size.
  "src/components/dashboard/tab-bar.tsx::px-[8px]",
  "src/components/dashboard/tab-bar.tsx::-top-[4px]",
  "src/components/dashboard/tab-bar.tsx::-right-[4px]",
  "src/components/dashboard/tab-bar.tsx::px-[4px]",
])

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return files(p)
    return /\.(tsx|ts)$/.test(name) ? [p] : []
  })
}

describe("spacing tokens", () => {
  it("no raw px/rem/em spacing values outside the scale", () => {
    const root = process.cwd()
    const offenders: string[] = []
    for (const file of files(join(root, "src"))) {
      const rel = relative(root, file).replaceAll("\\", "/")
      for (const m of readFileSync(file, "utf8").matchAll(SPACING)) {
        const value = m[1]!.replaceAll("_", " ").trim()
        const cls = m[0].replace(/^(?:[a-z0-9]+:)*/, "")
        if (RAW_LENGTH.test(value) && !EXCEPTIONS.has(`${rel}::${cls}`)) offenders.push(`${rel}: ${m[0]}`)
      }
    }
    expect(offenders, `Use the spacing scale instead:\n${offenders.join("\n")}`).toEqual([])
  })
})
