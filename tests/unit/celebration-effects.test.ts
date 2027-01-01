import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CelebrationEffects, ROCKETS } from "@/features/loyalty/celebration-effects"

describe("CelebrationEffects", () => {
  let canvas: HTMLCanvasElement
  let arcs: number
  let clears: number
  /** Calls the drawing loop every `gap` ms for `ms`. */
  let frames: FrameRequestCallback[]
  let now: number
  const run = (ms: number, gap = 16) => {
    for (const end = now + ms; now < end; ) {
      now += gap
      frames.splice(0).forEach((f) => f(now))
    }
  }

  beforeEach(() => {
    ;[arcs, clears, frames, now] = [0, 0, [], 1000]
    vi.spyOn(performance, "now").mockImplementation(() => now)
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f))
    vi.stubGlobal("cancelAnimationFrame", () => (frames = []))
    const gradient = { addColorStop() {} }
    const known: Record<string, unknown> = { arc: () => arcs++, clearRect: () => clears++, createRadialGradient: () => gradient }
    const ctx = new Proxy(known, { get: (o, k: string) => o[k] ?? (() => {}), set: () => true })
    canvas = document.createElement("canvas")
    canvas.getContext = (() => ctx) as unknown as typeof canvas.getContext
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("stops drawing when the last piece is gone", () => {
    const effects = new CelebrationEffects(canvas)
    effects.confetti(10, 10, 20, 0, 360, 1, 500)
    effects.firework(ROCKETS[0])
    run(400)
    expect(arcs).toBeGreaterThan(0)
    run(1500)
    expect(frames).toHaveLength(0)
  })

  it("never draws more than its limit, however often the guest taps", () => {
    const effects = new CelebrationEffects(canvas)
    for (let i = 0; i < 100; i++) effects.confetti(10, 10, 20, 0, 360)
    arcs = 0
    run(16)
    expect(arcs).toBeGreaterThan(0)
    expect(arcs).toBeLessThanOrEqual(180)
  })

  it("draws less, and less often, on a device that can't keep up", () => {
    const drawn = (gap: number) => {
      const effects = new CelebrationEffects(canvas, 800)
      run(800, gap)
      const pixels = canvas.width * canvas.height
      effects.confetti(10, 10, 100, 0, 360)
      ;[arcs, clears] = [0, 0]
      run(160)
      effects.destroy()
      return { pixels, arcs, clears }
    }
    const [fast, slow] = [drawn(16), drawn(60)]
    expect(slow.pixels).toBeLessThan(fast.pixels)
    expect(slow.arcs).toBeLessThan(fast.arcs / 2)
    expect(slow.clears).toBeLessThan(fast.clears)
  })
})
