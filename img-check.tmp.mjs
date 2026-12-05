// Opens live pages in Chromium (phone size) and reports images that failed to load, plus console errors.
import { chromium, devices } from "@playwright/test"

const base = process.argv[2]
const paths = process.argv.slice(3)
const browser = await chromium.launch()
const ctx = await browser.newContext({ ...devices["iPhone 13"] })
const page = await ctx.newPage()
const problems = []
page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text().slice(0, 200)}`))
page.on("requestfailed", (r) => r.resourceType() === "image" && problems.push(`failed: ${r.url().slice(0, 160)} ${r.failure()?.errorText}`))
page.on("response", (r) => r.request().resourceType() === "image" && r.status() >= 400 && problems.push(`${r.status()}: ${r.url().slice(0, 160)}`))
for (const p of paths) {
  problems.length = 0
  await page.goto(base + p, { waitUntil: "load", timeout: 60000 })
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
    }
  })
  await page.waitForTimeout(1500)
  const imgs = await page.$$eval("img", (els) =>
    els.map((i) => ({ src: (i.currentSrc || i.src).slice(0, 140), ok: i.complete && i.naturalWidth > 0, w: i.clientWidth, h: i.clientHeight })),
  )
  const broken = imgs.filter((i) => !i.ok)
  console.log(`\n${p}: ${imgs.length} imgs, ${broken.length} not loaded`)
  for (const b of broken) console.log(`  broken ${b.w}x${b.h} ${b.src}`)
  for (const x of [...new Set(problems)]) console.log(`  ${x}`)
}
await browser.close()
