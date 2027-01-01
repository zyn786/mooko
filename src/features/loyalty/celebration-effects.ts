/*
 * Everything that flies during a stamp celebration, drawn on one canvas in one loop: as page elements
 * a few hundred pieces brought older phones to a standstill. It runs on the clock, so a slow device
 * shows fewer frames but ends on time, and it turns itself down when frames take too long.
 */

const LIME = "#C7F36B"
const WHITE = "#FFFFFF"
const GOLD = "#F5B83D"
const PINK = "#F59A9A"
const LEAF = "#8CBF35"

const MAX_PIECES = 180
const MAX_BURSTS = 7
/** Canvas pixels: enough to look sharp, few enough to send to the screen on every frame. */
const PIXELS = { phone: 900_000, desktop: 2_100_000, light: 400_000 }
const SLOW_FRAME = 30
const VERY_SLOW_FRAME = 48
/** A weak device draws the flying pieces about 30 times a second, which leaves time for Mooko. */
const LIGHT_GAP = 26

const RISE = 420
const BURST = 680
/** When each rocket leaves (ms after the stamp lands), where it bursts (-1 to 1 across, 0 to 1 down), its size and colours. */
export const ROCKETS = [
  [1000, -0.8, 0.16, 1, LIME, WHITE],
  [1300, 0.8, 0.12, 1.15, GOLD, WHITE],
  [1620, -0.35, 0.08, 0.9, PINK, GOLD],
  [1880, 0.5, 0.2, 1, LIME, GOLD],
  [2100, -0.75, 0.26, 1.1, WHITE, LIME],
] as const
export type Rocket = (typeof ROCKETS)[number]

/** `draw` gets how far along it is, from 0 to 1. */
type Piece = { start: number; life: number; weight: number; draw: (ctx: CanvasRenderingContext2D, t: number) => void }

const out = (t: number) => 1 - (1 - t) ** 3
/** From a to b to c, with b at `mid`. */
const via = (t: number, mid: number, a: number, b: number, c: number) => (t < mid ? a + (b - a) * (t / mid) : b + (c - b) * ((t - mid) / (1 - mid)))

export class CelebrationEffects {
  private pieces: Piece[] = []
  private frame = 0
  private last = 0
  private tick = 0
  private slow = 0
  private verySlow = 0
  private watchUntil = 0
  private scale = 1
  private note: Path2D | null = null
  private readonly ctx: CanvasRenderingContext2D | null
  /** A weak device: fewer pieces, on a coarser canvas, drawn less often. */
  private light = (navigator.hardwareConcurrency ?? 8) <= 2 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 2

  /** Spends the first `watch` ms, before anything flies, finding out how fast this device is. */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    watch = 0,
    /** Called once when even the lighter version is too much. */
    private onVerySlow = () => {},
  ) {
    this.ctx = canvas.getContext("2d")
    this.fit()
    window.addEventListener("resize", this.fit)
    this.watchUntil = performance.now() + watch
    if (this.ctx && watch) this.frame = requestAnimationFrame(this.step)
  }

  destroy() {
    window.removeEventListener("resize", this.fit)
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.pieces = []
    this.ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height)
  }

  /** Shoots `count` pieces from a point; each is gone after `life` + 300 ms. Angles in degrees; a spread of 360 is every direction. */
  confetti(x: number, y: number, count: number, angle: number, spread: number, power = 1, life = 1100) {
    count = Math.min(Math.ceil(count * (this.light ? 0.5 : 1)), this.room())
    for (let i = 0; i < count; i++) {
      const kind = i % 4
      const at = ((angle + (spread === 360 ? (i / count) * 360 : (Math.random() - 0.5) * spread)) * Math.PI) / 180
      const far = (110 + Math.random() * 170) * power
      const [dx, dy, turn] = [Math.cos(at) * far, Math.sin(at) * far, (Math.random() - 0.5) * 15]
      const color = [WHITE, LIME, LIME, LEAF][kind]!
      this.add(life + Math.random() * 300, 1, 0, (ctx, t) => {
        // Out fast, then it sinks and fades.
        const fly = out(Math.min(1, t / 0.4))
        const sink = Math.max(0, (t - 0.4) / 0.6)
        const size = (0.3 + 0.7 * fly) * (1 - 0.2 * sink)
        const [px, py] = [x + dx * (fly + 0.25 * sink), y + dy * fly + 260 * sink * sink]
        ctx.globalAlpha = 1 - sink
        ctx.beginPath()
        if (kind === 0) {
          ctx.fillStyle = color
          ctx.arc(px, py, 4 * size, 0, 7)
          ctx.fill()
          return
        }
        ctx.strokeStyle = color
        ctx.lineWidth = [0, 6, 3, 5][kind]! * size
        if (kind === 2) ctx.arc(px, py, 4.5 * size, 0, 7)
        else {
          const half = (kind === 1 ? 4 : 2.5) * size
          const [cos, sin] = [Math.cos(turn * t) * half, Math.sin(turn * t) * half]
          ctx.moveTo(px - cos, py - sin)
          ctx.lineTo(px + cos, py + sin)
        }
        ctx.stroke()
      })
    }
  }

  /** Two music notes drift up and away. */
  notes(x: number, y: number) {
    if (this.room() < 2) return
    this.note ??= new Path2D("M9 18V5l12-2v13M3 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M15 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0")
    const note = this.note
    for (const [dx, dy, delay] of [[34, -74, 0], [68, -38, 90]] as const) {
      this.add(750, 1, delay, (ctx, t) => {
        const size = via(t, 0.4, 0.2, 1.1, 0.9) * 1.17
        const go = out(t)
        ctx.save()
        ctx.globalAlpha = via(t, 0.4, 0, 1, 0)
        ctx.translate(x + dx * go, y + dy * go)
        ctx.rotate(via(t, 0.4, -0.35, 0.2, -0.17))
        ctx.scale(size, size)
        ctx.translate(-12, -12)
        ctx.strokeStyle = LIME
        ctx.lineWidth = 2.5
        ctx.stroke(note)
        ctx.restore()
      })
    }
  }

  /** Two rings spread from a stamp that just landed. */
  rings(x: number, y: number, radius: number) {
    for (const delay of [0, 110]) {
      this.add(620, 1, delay, (ctx, t) => {
        const size = 1 + 2.2 * out(t)
        ctx.globalAlpha = 1 - t
        ctx.strokeStyle = LIME
        ctx.lineWidth = 4 * size
        ctx.beginPath()
        ctx.arc(x, y, radius * size, 0, 7)
        ctx.stroke()
      })
    }
  }

  /** A rocket climbs from the bottom and bursts into streaks that fly out and sink. Gone after 1.1 s. */
  firework([, across, down, size, color, tip]: Rocket) {
    if (this.pieces.filter((p) => p.weight > 1).length >= (this.light ? 3 : MAX_BURSTS)) return
    const x = innerWidth / 2 + across * Math.min(innerWidth * 0.42, 440)
    const y = Math.max(44, innerHeight * down)
    this.add(RISE + BURST, 6, 0, (ctx, t) => {
      const ms = t * (RISE + BURST)
      if (ms < RISE) {
        const head = y + (innerHeight - y) * (1 - out(ms / RISE))
        const tail = 60 * (1 - ms / RISE) + 12
        ctx.lineWidth = 4
        ctx.globalAlpha = 0.45
        line(ctx, color, x, head + tail, x, head)
        ctx.globalAlpha = 1
        line(ctx, tip, x, head + tail * 0.3, x, head)
        return
      }
      const b = (ms - RISE) / BURST
      if (b < 0.45 && !this.light) {
        const glow = 90 * size * out(b / 0.45)
        const light = ctx.createRadialGradient(x, y, 0, x, y, glow + 1)
        light.addColorStop(0, color)
        light.addColorStop(1, `${color}00`)
        ctx.globalAlpha = 0.8 * (1 - b / 0.45)
        ctx.fillStyle = light
        ctx.fillRect(x - glow, y - glow, glow * 2, glow * 2)
      }
      const reach = b < 0.45 ? 0.8 * out(b / 0.45) : 0.8 + 0.2 * ((b - 0.45) / 0.55)
      const long = via(b, 0.45, 5, 26, 7)
      const low = y + via(b, 0.45, 0, 4, 26)
      ctx.globalAlpha = b < 0.45 ? 1 : 1 - (b - 0.45) / 0.55
      ctx.lineWidth = 3
      // An outer ring of long streaks with bright tips, and a smaller one of the other colour inside it.
      for (const [count, far, from, to, shade] of [[12, 74, 0, 1, color], [12, 74, 0.65, 1, tip], [6, 38, 0, 1, tip]] as const) {
        ctx.beginPath()
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + (count === 6 ? 0.26 : 0)
          const [cos, sin, near] = [Math.cos(angle), Math.sin(angle), far * size * reach]
          ctx.moveTo(x + cos * (near + long * from), low + sin * (near + long * from))
          ctx.lineTo(x + cos * (near + long * to), low + sin * (near + long * to))
        }
        ctx.strokeStyle = shade
        ctx.stroke()
      }
    })
  }

  /** How many more pieces fit, for a guest who keeps tapping. */
  private room() {
    return Math.max(0, (this.light ? MAX_PIECES / 2 : MAX_PIECES) - this.pieces.length)
  }

  private add(life: number, weight: number, delay: number, draw: Piece["draw"]) {
    if (!this.ctx) return
    this.pieces.push({ start: performance.now() + delay, life, weight, draw })
    if (this.frame) return
    this.last = this.tick = 0
    this.frame = requestAnimationFrame(this.step)
  }

  private fit = () => {
    const pixels = this.light ? PIXELS.light : innerWidth < 768 ? PIXELS.phone : PIXELS.desktop
    this.scale = Math.min(window.devicePixelRatio || 1, Math.sqrt(pixels / (innerWidth * innerHeight)))
    this.canvas.width = Math.round(innerWidth * this.scale)
    this.canvas.height = Math.round(innerHeight * this.scale)
  }

  /** A few slow frames, net, and it does less. One slow frame says nothing. */
  private judge(now: number) {
    const gap = this.tick ? now - this.tick : 0
    this.tick = now
    if (!gap) return
    this.slow = Math.max(0, this.slow + (gap > SLOW_FRAME ? 1 : -0.5))
    this.verySlow = Math.max(0, this.verySlow + (gap > VERY_SLOW_FRAME ? 1 : -0.5))
    if (this.slow >= 4 && !this.light) {
      this.light = true
      this.fit()
    }
    if (this.verySlow >= 4) {
      this.onVerySlow()
      this.onVerySlow = () => {}
    }
  }

  private step = () => {
    const ctx = this.ctx!
    const now = performance.now()
    this.judge(now)
    if (this.light && now - this.last < LIGHT_GAP) {
      this.frame = requestAnimationFrame(this.step)
      return
    }
    this.last = now
    if (!this.pieces.length) {
      this.frame = now < this.watchUntil ? requestAnimationFrame(this.step) : 0
      return
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0)
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    this.pieces = this.pieces.filter((p) => now < p.start + p.life)
    for (const p of this.pieces) if (now >= p.start) p.draw(ctx, (now - p.start) / p.life)
    this.frame = this.pieces.length || now < this.watchUntil ? requestAnimationFrame(this.step) : 0
  }
}

function line(ctx: CanvasRenderingContext2D, color: string, x1: number, y1: number, x2: number, y2: number) {
  ctx.strokeStyle = color
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}
