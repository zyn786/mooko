// Renders Mooko app icons from one SVG using Playwright's Chromium (no image deps).
//   node scripts/generate-icons.mjs
// Outputs: public/icons/*.png and src/app/icon.png (favicon).
import { mkdirSync } from "node:fs"
import { chromium } from "@playwright/test"

const BLACK = "#111111"
const LIME = "#C7F36B"

/**
 * Brand mark: lowercase "m" in white on black with the lime dot.
 * `inset` shrinks the artwork so maskable icons keep it inside the 80% safe zone.
 */
function svg(size, { inset = 0, rounded = true } = {}) {
  const r = rounded ? size * 0.22 : 0
  const s = size * (1 - inset * 2)
  const o = size * inset
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${r}" fill="${BLACK}"/>
  <g transform="translate(${o} ${o}) scale(${s / 100})">
    <text x="47" y="71" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif"
          font-weight="900" font-size="66" fill="#ffffff" letter-spacing="-2">m</text>
    <circle cx="81" cy="27" r="9" fill="${LIME}"/>
  </g>
</svg>`
}

const targets = [
  { file: "public/icons/icon-192.png", size: 192 },
  { file: "public/icons/icon-512.png", size: 512 },
  // Maskable: full-bleed background, artwork inside the safe zone.
  { file: "public/icons/maskable-192.png", size: 192, inset: 0.12, rounded: false },
  { file: "public/icons/maskable-512.png", size: 512, inset: 0.12, rounded: false },
  // iOS applies its own corner mask; supply a square image.
  { file: "public/icons/apple-touch-icon.png", size: 180, rounded: false },
  { file: "src/app/icon.png", size: 64 },
]

mkdirSync("public/icons", { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ deviceScaleFactor: 1 })
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size })
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${svg(t.size, t)}</body></html>`,
  )
  await page.locator("svg").screenshot({ path: t.file, omitBackground: true })
  console.log(`wrote ${t.file}`)
}
await browser.close()
