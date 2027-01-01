import QRCode from "qrcode"
import { buildCardsPdf, qrModules, type CardArt } from "./table-cards-pdf"

/** A6 at 300 dpi. */
const W = 1240
const H = 1748
const HEADER = 380

/** The café's name on one line, or on two when one would be small. */
function nameLines(ctx: CanvasRenderingContext2D, name: string, font: (size: number) => string) {
  const room = W - 160
  const fit = (lines: string[], from: number, to: number) => {
    for (let size = from; size >= to; size -= 4) {
      ctx.font = font(size)
      if (lines.every((l) => ctx.measureText(l).width <= room)) return { lines, size }
    }
    return null
  }
  const one = fit([name], 128, 84)
  if (one) return one
  const words = name.split(/\s+/)
  // Split where the two lines are closest in length.
  const halves = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")])
  halves.sort((a, b) => Math.abs(a[0]!.length - a[1]!.length) - Math.abs(b[0]!.length - b[1]!.length))
  return (halves[0] && fit(halves[0], 108, 32)) ?? fit([name], 80, 20) ?? { lines: [name], size: 20 }
}

/** What every card shares. Drawn by the browser, so names in any script look right. */
async function drawArt(name: string): Promise<CardArt> {
  const heading = getComputedStyle(document.querySelector("h1") ?? document.body).fontFamily
  const body = getComputedStyle(document.body).fontFamily
  const title = (size: number) => `800 ${size}px ${heading}`
  await Promise.all([document.fonts.load(title(88), name), document.fonts.load(`500 40px ${body}`)])

  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")!
  ctx.fillStyle = "#fff"
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = "#C7F36B"
  ctx.fillRect(0, 0, W, HEADER)
  ctx.fillStyle = "#111"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  const { lines, size } = nameLines(ctx, name, title)
  lines.forEach((line, i) => ctx.fillText(line, W / 2, HEADER / 2 + (i - (lines.length - 1) / 2) * size * 1.12))
  ctx.textBaseline = "alphabetic"
  ctx.font = title(88)
  ctx.fillText("Scan. Menu. Wi-Fi.", W / 2, 1520)
  ctx.fillStyle = "#6B6B6B"
  ctx.font = `500 40px ${body}`
  ctx.fillText("No app needed", W / 2, 1600)

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.92))
  if (!blob) throw new Error("canvas")
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), width: W, height: H }
}

export async function makeCardsPdf(name: string, tables: { label: string; url: string }[]): Promise<Blob> {
  const art = await drawArt(name)
  const pages = tables.map((t) => ({
    label: t.label,
    qr: qrModules(QRCode.create(t.url, { errorCorrectionLevel: "M" }).modules),
  }))
  return new Blob([buildCardsPdf(art, pages)], { type: "application/pdf" })
}
