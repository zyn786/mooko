import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MascotEngine, MOODS, spring } from "@/components/mascot/engine"

const PARTS = ["peek", "turn", "pupil", "lid", "cheek", "heart", "blush", "shut", "mouth"]

function build() {
  const el = document.createElement("div")
  el.innerHTML = `<svg><g data-body></g><g data-eyes></g>${PARTS.map((p) => `<g data-${p}="1"></g>`).join("")}</svg>`
  document.body.append(el)
  return el
}
/** How far down Mooko is. */
const height = (el: Element) => Number(/translate\(\S+ ([\d.-]+)\)/.exec(el.querySelector("[data-peek]")!.getAttribute("transform")!)![1]) - 110

describe("spring", () => {
  const run = (hz: number) => {
    let [at, speed] = [0, 0]
    for (let i = 0; i < hz * 0.2; i++) [at, speed] = spring(at, speed, 100, [300, 23], 1000 / hz)
    return at
  }

  it("moves the same on 60, 120 and 144 Hz screens", () => {
    expect(Math.abs(run(60) - run(120))).toBeLessThan(1)
    expect(Math.abs(run(60) - run(144))).toBeLessThan(2.5) // 0.2 s is not a whole number of frames here
  })

  it("comes to rest on its goal", () => {
    let [at, speed] = [0, 0]
    for (let i = 0; i < 120; i++) [at, speed] = spring(at, speed, 100, [300, 23], 16.7)
    expect(at).toBeCloseTo(100, 1)
  })
})

describe("MascotEngine", () => {
  let engine: MascotEngine
  let el: HTMLElement

  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} })
    // jsdom has no animations: the sparkles and blinks are not what is tested here.
    Element.prototype.animate = vi.fn(() => ({}) as Animation)
    el = build()
    engine = new MascotEngine(el, { sleepAfter: 0, ducks: false, rises: true })
  })
  afterEach(() => {
    engine.destroy()
    el.remove()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it("keeps moving while the mouse reports faster than the screen draws", () => {
    engine.feel(4)
    const start = height(el)
    for (let i = 0; i < 400; i++) {
      document.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: i, clientY: 5 }))
      vi.advanceTimersByTime(2)
    }
    expect(height(el)).toBeLessThan(start - 50)
    expect(height(el)).toBeCloseTo(MOODS[4].peek, 0)
  })

  it("turns one reaction into another without a jump", () => {
    engine.feel(4)
    vi.advanceTimersByTime(1500)
    const steps: number[] = []
    let last = height(el)
    for (let i = 0; i < 60; i++) {
      if (i % 9 === 0) engine.cheer(i % 2 ? 5 : 4)
      vi.advanceTimersByTime(16)
      steps.push(Math.abs(height(el) - last))
      last = height(el)
    }
    expect(Math.max(...steps)).toBeGreaterThan(1)
    expect(Math.max(...steps)).toBeLessThan(13)
  })

  it("stops drawing once it rests", () => {
    engine.feel(4)
    vi.advanceTimersByTime(2000)
    const draw = vi.spyOn(window, "requestAnimationFrame")
    vi.advanceTimersByTime(300)
    expect(draw).not.toHaveBeenCalled()
  })

  it("never shows the white of an eye at the line it peeks over", () => {
    for (const mood of Object.values(MOODS)) expect(62 + mood.peek).toBeLessThan(99)
  })
})
