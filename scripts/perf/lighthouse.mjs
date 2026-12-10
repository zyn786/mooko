#!/usr/bin/env node
/**
 * Lighthouse gate for the key pages (Phase 8 targets). Fails (exit 1) when a median misses:
 *   mobile  (mid-range Android, 4G: 9 Mbps / 85 ms, 2x CPU): LCP < 2500 ms, CLS < 0.1, TBT < 200 ms
 *   desktop (Lighthouse desktop preset):                     LCP < 1500 ms, CLS < 0.1, TBT < 200 ms
 *
 * Usage: pnpm perf [baseUrl] [--runs=3] [--cookie-file=tests/e2e/.auth/owner.json]
 * Run against a production build (`pnpm build && pnpm start`) or a deployed URL.
 * Dashboard pages are measured only when a saved session (cookie file) is available.
 */
import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const args = process.argv.slice(2)
const base = (args.find((a) => !a.startsWith("--")) ?? "http://localhost:3100").replace(/\/$/, "")
const runs = Number(args.find((a) => a.startsWith("--runs="))?.split("=")[1] ?? 3)
const cookieFile = args.find((a) => a.startsWith("--cookie-file="))?.split("=")[1] ?? "tests/e2e/.auth/owner.json"
const slug = process.env.PERF_SLUG ?? "e2e-cafe"

const MOBILE = [
  "--throttling-method=devtools",
  "--throttling.requestLatencyMs=85",
  "--throttling.downloadThroughputKbps=9000",
  "--throttling.uploadThroughputKbps=3000",
  "--throttling.cpuSlowdownMultiplier=2",
]
const DESKTOP = ["--preset=desktop"]
const LIMITS = { mobile: { lcp: 2500 }, desktop: { lcp: 1500 }, cls: 0.1, tbt: 200 }

const dir = mkdtempSync(join(tmpdir(), "mooko-lh-"))
let headersArg = []
if (existsSync(cookieFile)) {
  const host = new URL(base).hostname
  const cookies = JSON.parse(readFileSync(cookieFile, "utf8")).cookies.filter((c) => host.endsWith(c.domain.replace(/^\./, "")))
  if (cookies.length) {
    const file = join(dir, "headers.json")
    writeFileSync(file, JSON.stringify({ Cookie: cookies.map((c) => `${c.name}=${c.value}`).join("; ") }))
    headersArg = [`--extra-headers=${file}`]
  }
}

const pages = [
  { path: `/b/${slug}`, profiles: ["mobile", "desktop"] },
  { path: `/b/${slug}/menu`, profiles: ["mobile", "desktop"] },
  { path: "/pricing", profiles: ["mobile", "desktop"] },
  { path: "/", profiles: ["mobile", "desktop"] },
  ...(headersArg.length
    ? [
        { path: "/dashboard", profiles: ["desktop"], auth: true },
        { path: "/dashboard/menu", profiles: ["desktop"], auth: true },
        { path: "/dashboard/profile", profiles: ["desktop"], auth: true },
        { path: "/dashboard/feedback", profiles: ["desktop"], auth: true },
      ]
    : []),
]

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]
const failures = []
console.log(`Lighthouse gate: ${base} (${runs} runs, median)\n`)
console.log("| Page | Profile | LCP | CLS | TBT | Result |\n|---|---|---|---|---|---|")
for (const p of pages) {
  for (const profile of p.profiles) {
    const lcp = []
    const cls = []
    const tbt = []
    for (let i = 0; i < runs; i++) {
      const out = join(dir, `run.json`)
      rmSync(out, { force: true })
      const res = spawnSync(
        "npx",
        [
          "--yes",
          "lighthouse@12",
          base + p.path,
          "--quiet",
          "--chrome-flags=--headless=new",
          "--only-categories=performance",
          "--output=json",
          `--output-path=${out}`,
          ...(profile === "mobile" ? MOBILE : DESKTOP),
          ...(p.auth ? headersArg : []),
        ],
        { stdio: "ignore", shell: process.platform === "win32" },
      )
      // Windows: Lighthouse can exit 1 after writing the report (Chrome temp-profile cleanup, EPERM).
      // A fresh report is still a valid run; only a missing one is a failure.
      if (res.status !== 0 && !existsSync(out)) {
        failures.push(`${p.path} ${profile}: lighthouse exited ${res.status}`)
        break
      }
      const lhr = JSON.parse(readFileSync(out, "utf8"))
      const a = lhr.audits
      // A failed run can still write a report: runtimeError set, metrics without numericValue.
      if (lhr.runtimeError || a["largest-contentful-paint"]?.numericValue === undefined) {
        failures.push(`${p.path} ${profile}: lighthouse run failed (${lhr.runtimeError?.code ?? "no metrics"})`)
        break
      }
      lcp.push(a["largest-contentful-paint"].numericValue)
      cls.push(a["cumulative-layout-shift"].numericValue)
      tbt.push(a["total-blocking-time"].numericValue)
    }
    if (!lcp.length) continue
    const m = { lcp: median(lcp), cls: median(cls), tbt: median(tbt) }
    const bad = []
    if (m.lcp >= LIMITS[profile].lcp) bad.push(`LCP ${Math.round(m.lcp)} ≥ ${LIMITS[profile].lcp}`)
    if (m.cls >= LIMITS.cls) bad.push(`CLS ${m.cls.toFixed(3)} ≥ ${LIMITS.cls}`)
    if (m.tbt >= LIMITS.tbt) bad.push(`TBT ${Math.round(m.tbt)} ≥ ${LIMITS.tbt}`)
    if (bad.length) failures.push(`${p.path} ${profile}: ${bad.join(", ")}`)
    console.log(
      `| ${p.path} | ${profile} | ${Math.round(m.lcp)} ms | ${m.cls.toFixed(3)} | ${Math.round(m.tbt)} ms | ${bad.length ? "FAIL" : "pass"} |`,
    )
  }
}
if (failures.length) {
  console.error(`\n${failures.length} failing:\n- ${failures.join("\n- ")}`)
  process.exit(1)
}
console.log("\nAll pages within targets.")
