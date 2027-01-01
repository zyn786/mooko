import { EMOTES, MOODS, stampMood } from "@/components/mascot/engine"

/*
 * The picture guests post: 1080 x 1920, the size of an Instagram story or WhatsApp status, drawn on
 * the phone itself. Top and bottom stay clear of the apps' own buttons. It never carries the counter code.
 */
export const LOOKS = {
  black: { name: "Black", bg: "#111111", ink: "#FFFFFF", soft: "#A9A9A2", card: "#2A2A28", slot: "#6A6A64", mooko: "#C7F36B", eye: "#FFFFFF" },
  lime: { name: "Lime", bg: "#C7F36B", ink: "#111111", soft: "#4C6120", card: "#111111", slot: "#55554F", mooko: "#FFFFFF", eye: "#C7F36B" },
  light: { name: "Light", bg: "#F7F7F5", ink: "#111111", soft: "#636363", card: "#111111", slot: "#55554F", mooko: "#C7F36B", eye: "#FFFFFF" },
} as const
export type Look = keyof typeof LOOKS

export type SharePicture = {
  restaurant: string
  place: string | null
  logoUrl: string | null
  /** The page's address, printed small at the bottom. */
  link: string
  stamps: number
  total: number
  /** "2 more to your free coffee". */
  line: string
  fonts: { heading: string; body: string }
}

const TAU = Math.PI * 2
const LIME = "#C7F36B"

function load(src: string, cors = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    if (cors) img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

const icon = (name: "stamp" | "gift", color: string) =>
  load(
    `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${EMOTES[name]}</svg>`,
    )}`,
  )

/** The same shape and moods as the one on the page. It sits behind the line at `y`. */
function drawMooko(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, mood: (typeof MOODS)[5], look: (typeof LOOKS)[Look]) {
  const dot = (cx: number, cy: number, r: number, fill: string) => {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, TAU)
    ctx.fillStyle = fill
    ctx.fill()
  }
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, 1080, y)
  ctx.clip()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  // 99 is the line, 20 how much higher the page draws it (110 to -130 in the engine).
  ctx.translate(0, mood.peek - 99 - 20)
  ctx.fillStyle = look.mooko
  ctx.fill(new Path2D("M26 46a25 25 0 0 1 44-16a25 25 0 0 1 44 16V170H26z"))
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(70 + side * 18.5, 48)
    ctx.beginPath()
    ctx.arc(0, 0, 14, 0, TAU)
    ctx.clip()
    dot(0, 0, 14, look.eye)
    dot(-3, 2 - mood.cheek * 6, mood.pupil, "#111111")
    if (mood.cheek) dot(0, 34 - mood.cheek * 28, 20, look.mooko)
    ctx.restore()
  }
  const { width: w, curve: c, open } = mood
  const mouth = new Path2D(`M${70 - w} 70Q70 ${70 + c} ${70 + w} 70Q70 ${70 + c + open} ${70 - w} 70Z`)
  Object.assign(ctx, { fillStyle: "#111111", strokeStyle: "#111111", lineWidth: 3, lineJoin: "round", lineCap: "round" })
  ctx.fill(mouth)
  ctx.stroke(mouth)
  ctx.restore()
}

/** Lines that fit the width; a last line that is still too long ends in "…". */
export function wrapText(measure: (text: string) => number, text: string, width: number, max: number): string[] {
  const lines = [""]
  for (const word of text.split(/\s+/)) {
    const next = `${lines.at(-1)} ${word}`.trim()
    if (lines.at(-1) && measure(next) > width) lines.push(word)
    else lines[lines.length - 1] = next
  }
  const kept = lines.slice(0, max)
  const cut = (line: string, more: boolean) => {
    if (!more && measure(line) <= width) return line
    while (line && measure(`${line}…`) > width) line = line.slice(0, -1)
    return `${line.trimEnd()}…`
  }
  return kept.map((line, i) => cut(line, i === max - 1 && lines.length > max))
}

export async function drawSharePicture(p: SharePicture, lookName: Look): Promise<File> {
  const look = LOOKS[lookName]
  const { heading, body } = p.fonts
  const full = p.stamps >= p.total
  // Fonts, icons and logo at once; the picture is drawn without whatever doesn't load.
  const [logo, on, off, gift] = await Promise.all([
    p.logoUrl ? load(p.logoUrl, true).catch(() => null) : null,
    icon("stamp", "#111111"),
    icon("gift", LIME),
    icon("gift", "#111111"),
    document.fonts.load(`700 60px ${heading}`).catch(() => null),
    document.fonts.load(`500 40px ${body}`).catch(() => null),
  ])
  const canvas = Object.assign(document.createElement("canvas"), { width: 1080, height: 1920 })
  const ctx = canvas.getContext("2d")!
  const text = (value: string, x: number, y: number, font: string, color: string, width = 900) => {
    ctx.font = font
    ctx.fillStyle = color
    ctx.fillText(wrapText((t) => ctx.measureText(t).width, value, width, 1)[0]!, x, y)
  }
  ctx.fillStyle = look.bg
  ctx.fillRect(0, 0, 1080, 1920)

  const left = logo ? 222 : 90
  if (logo) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(142, 322, 52, 0, TAU)
    ctx.clip()
    ctx.fillStyle = "#FFFFFF"
    ctx.fillRect(90, 270, 104, 104)
    ctx.drawImage(logo, 90, 270, 104, 104)
    ctx.restore()
  }
  text(p.restaurant, left, p.place ? 318 : 338, `700 46px ${heading}`, look.ink, 990 - left)
  if (p.place) text(p.place, left, 366, `500 32px ${body}`, look.soft, 990 - left)

  const size = p.stamps > 9 ? 280 : 340
  text(String(p.stamps), 80, 780, `700 ${size}px ${heading}`, look.ink)
  const wide = ctx.measureText(String(p.stamps)).width
  text(`/ ${p.total}`, 80 + wide + 24, 780, `700 100px ${heading}`, look.soft)
  text(full ? "card full!" : p.stamps === 1 ? "stamp collected" : "stamps collected", 90, 870, `500 44px ${body}`, look.soft)
  drawMooko(ctx, 594, 940, 3.1, full ? MOODS[5] : { ...stampMood(p.stamps, p.total), pupil: 8 }, look)

  ctx.fillStyle = look.card
  ctx.beginPath()
  ctx.roundRect(80, 940, 920, 500, 60)
  ctx.fill()
  const rows = p.total <= 5 ? 1 : p.total <= 12 ? 2 : p.total <= 21 ? 3 : 4
  const columns = Math.ceil(p.total / rows)
  const [stepX, stepY] = [840 / columns, 430 / rows]
  const radius = Math.min(stepX, stepY) * 0.41
  for (let i = 0; i < p.total; i++) {
    const x = 120 + stepX * ((i % columns) + 0.5)
    const y = 975 + stepY * (Math.floor(i / columns) + 0.5)
    const [done, last] = [i < p.stamps, i === p.total - 1]
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, TAU)
    if (done) {
      ctx.fillStyle = LIME
      ctx.fill()
    } else {
      ctx.setLineDash(last ? [] : [12, 12])
      ctx.lineWidth = 4
      ctx.strokeStyle = last ? LIME : look.slot
      ctx.stroke()
      ctx.setLineDash([])
    }
    if (done || last) ctx.drawImage(last ? (done ? gift : off) : on, x - radius * 0.42, y - radius * 0.42, radius * 0.84, radius * 0.84)
  }

  ctx.font = `700 60px ${heading}`
  const lines = wrapText((t) => ctx.measureText(t).width, p.line, 900, 3)
  lines.forEach((line, i) => text(line, 90, 1540 + i * 72, `700 60px ${heading}`, look.ink))
  text(p.link, 90, 1540 + lines.length * 72 + 10, `500 34px ${body}`, look.soft)

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"))
  if (!blob) throw new Error("No picture")
  return new File([blob], `stamp-card-${p.stamps}-of-${p.total}.png`, { type: "image/png" })
}
