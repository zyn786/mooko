#!/usr/bin/env node
/**
 * Runs the SQL smoke tests in supabase/tests against the LOCAL Supabase database only
 * (`pnpm supabase start` first). Never point this at production.
 *
 * Each file is one DO block that always rolls back by raising an exception; it passes when that
 * message starts with "ALL_PASSED". (They are not pgTAP files, so `supabase test db` can't run them.)
 *
 *   pnpm test:db                 # every file
 *   pnpm test:db events_smoke    # files whose name contains "events_smoke"
 */
import { execFileSync, spawnSync } from "node:child_process"
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"

const filter = process.argv[2] ?? ""
const dir = join(process.cwd(), "supabase", "tests")

let container
try {
  container = execFileSync("docker", ["ps", "--filter", "name=supabase_db_", "--format", "{{.Names}}"], {
    encoding: "utf8",
  })
    .split(/\r?\n/)
    .find(Boolean)
} catch {
  container = undefined
}
if (!container) {
  console.error("No local Supabase database container running. Start it with: pnpm supabase start")
  process.exit(1)
}

const files = readdirSync(dir)
  .filter((f) => f.endsWith(".sql") && f.includes(filter))
  .sort()
if (files.length === 0) {
  console.error(`No test files match "${filter}"`)
  process.exit(1)
}

let failed = 0
for (const file of files) {
  const sql = readFileSync(join(dir, file), "utf8")
  const run = spawnSync("docker", ["exec", "-i", container, "psql", "-U", "postgres", "-d", "postgres", "-q", "-X"], {
    input: sql,
    encoding: "utf8",
  })
  const output = `${run.stdout ?? ""}${run.stderr ?? ""}`
  const line = output.split(/\r?\n/).find((l) => l.includes("ERROR:")) ?? output.trim().split(/\r?\n/).pop() ?? ""
  const message = line.replace(/^.*ERROR:\s*/, "")
  if (message.startsWith("ALL_PASSED")) {
    console.log(`pass  ${file}  ${message.slice("ALL_PASSED:".length).trim()}`)
  } else {
    console.log(`FAIL  ${file}  ${message || "(no result)"}`)
    failed++
  }
}

console.log(`\n${files.length - failed}/${files.length} passed`)
process.exit(failed ? 1 : 0)
