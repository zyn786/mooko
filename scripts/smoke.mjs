#!/usr/bin/env node
/**
 * Post-deploy smoke test. Read-only: GET requests, plus one POST to the cron endpoint
 * without the secret, which must be refused. Safe to run against production.
 *
 *   pnpm smoke https://mooko.app
 *   pnpm smoke http://localhost:3100 --restaurant e2e-cafe
 *
 * Exit code 0 = all checks passed, 1 = at least one failed.
 */
const args = process.argv.slice(2)
const base = (args.find((a) => /^https?:\/\//.test(a)) ?? "http://localhost:3000").replace(/\/$/, "")
const restaurant = args.includes("--restaurant") ? args[args.indexOf("--restaurant") + 1] : null
const isHttps = base.startsWith("https://")

const results = []
async function check(name, fn) {
  const t0 = Date.now()
  try {
    await fn()
    results.push({ name, ok: true, ms: Date.now() - t0 })
  } catch (e) {
    results.push({ name, ok: false, ms: Date.now() - t0, error: e instanceof Error ? e.message : String(e) })
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}
const get = (path, init = {}) => fetch(base + path, { redirect: "manual", ...init })

// --- Public pages -------------------------------------------------------------------
for (const [path, text] of [
  ["/", "Mooko"],
  ["/pricing", "Simple plans"],
  ["/b/mooko", "mooko.app"],
  ["/login", "Sign in"],
  ["/register", "Step 1 of 2"],
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
  ["/unavailable", "short break"],
]) {
  await check(`GET ${path} → 200 and shows "${text}"`, async () => {
    const r = await get(path)
    assert(r.status === 200, `status ${r.status}`)
    const html = await r.text()
    assert(html.toLowerCase().includes(text.toLowerCase()), `missing text "${text}"`)
  })
}

await check("Health check: app and database up", async () => {
  const r = await get("/api/health")
  const body = await r.json().catch(() => ({}))
  assert(r.status === 200 && body.database === "ok", `status ${r.status}, database ${body.database}`)
})

await check("Unknown URL → 404", async () => {
  const r = await get(`/smoke-${Date.now().toString(36)}`)
  assert(r.status === 404, `status ${r.status}`)
})

// --- Security headers ---------------------------------------------------------------
await check("Security headers on /", async () => {
  const h = (await get("/")).headers
  for (const k of ["content-security-policy", "x-content-type-options", "referrer-policy", "x-frame-options"]) {
    assert(h.get(k), `missing ${k}`)
  }
  if (isHttps) assert(h.get("strict-transport-security"), "missing strict-transport-security")
})

// --- Auth and private areas ---------------------------------------------------------
for (const path of ["/dashboard", "/super-admin"]) {
  await check(`${path} signed out → redirect to login`, async () => {
    const r = await get(path)
    assert([302, 303, 307, 308].includes(r.status), `status ${r.status}`)
    assert((r.headers.get("location") ?? "").includes("/login"), `location ${r.headers.get("location")}`)
  })
}

await check("Cron endpoint refuses requests without the secret", async () => {
  const r = await get("/api/cron/subscriptions", { method: "POST" })
  assert(r.status === 403 || r.status === 503, `status ${r.status} (expected 403, or 503 if CRON_SECRET unset)`)
  if (r.status === 503) throw new Error("CRON_SECRET is not set on this deployment")
})

// --- QR / NFC entry point -----------------------------------------------------------
await check("Invalid QR code → /t-not-found", async () => {
  const r = await get("/t/0000000000")
  assert(r.status === 302, `status ${r.status}`)
  assert((r.headers.get("location") ?? "").endsWith("/t-not-found"), `location ${r.headers.get("location")}`)
  assert((r.headers.get("cache-control") ?? "").includes("no-store"), "QR redirect must be no-store")
})

// --- PWA ----------------------------------------------------------------------------
await check("Service worker served, never cached by the browser", async () => {
  const r = await get("/sw.js")
  assert(r.status === 200, `status ${r.status}`)
  assert((r.headers.get("cache-control") ?? "").includes("no-store"), "sw.js must be no-store")
  const js = await r.text()
  for (const p of ["/api", "/dashboard", "/super-admin", "/auth"]) assert(js.includes(p), `sw.js does not mention ${p}`)
})
await check("Web app manifest", async () => {
  const r = await get("/manifest.webmanifest")
  assert(r.status === 200, `status ${r.status}`)
  const m = await r.json()
  assert(m.name && m.icons?.length, "manifest missing name or icons")
})

// --- Search and sharing -------------------------------------------------------------
await check("robots.txt: private areas blocked (whole site on non-HTTPS/staging)", async () => {
  const r = await get("/robots.txt")
  assert(r.status === 200, `status ${r.status}`)
  const txt = await r.text()
  if (isHttps && !base.includes("staging")) {
    for (const p of ["/dashboard", "/super-admin", "/api/"])
      assert(txt.includes(`Disallow: ${p}`), `robots.txt doesn't block ${p}`)
    assert(txt.includes("Sitemap:"), "robots.txt has no Sitemap line")
  } else assert(/Disallow: \/\s*$/m.test(txt), "non-production robots.txt should block everything")
})
await check("sitemap.xml lists the home page", async () => {
  const r = await get("/sitemap.xml")
  assert(r.status === 200, `status ${r.status}`)
  assert((await r.text()).includes("<loc>"), "no <loc> entries")
})
await check("Share image (Open Graph) is a PNG and linked from /", async () => {
  const img = await get("/opengraph-image")
  assert(img.status === 200 && (img.headers.get("content-type") ?? "").includes("image/png"), `status ${img.status}`)
  const html = await (await get("/")).text()
  assert(html.includes('property="og:image"'), "home page has no og:image tag")
})

// --- Optional: a live restaurant ----------------------------------------------------
if (restaurant) {
  await check(`/b/${restaurant} is live`, async () => {
    const r = await get(`/b/${restaurant}`)
    assert(r.status === 200, `status ${r.status}`)
    const html = await r.text()
    assert(!html.includes("NEXT_REDIRECT;replace;/unavailable"), "restaurant shows the unavailable page (subscription lapsed?)")
  })
  await check(`/b/${restaurant}/menu responds`, async () => {
    const r = await get(`/b/${restaurant}/menu`)
    assert(r.status === 200, `status ${r.status}`)
  })
}

// --- Report -------------------------------------------------------------------------
const failed = results.filter((r) => !r.ok)
console.log(`\nSmoke test: ${base}\n`)
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}  (${r.ms} ms)${r.ok ? "" : `\n      ${r.error}`}`)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
process.exit(failed.length ? 1 : 0)
