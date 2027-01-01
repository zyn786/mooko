import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MascotEngine, MOODS, ROYAL, spring, stampMood } from "@/components/mascot/engine"

const PARTS = ["peek", "turn", "pupil", "lid", "cheek", "heart", "blush", "shut", "mouth", "horn", "crown"]

function build() {
  const el = document.createElement("div")
  el.innerHTML = `<svg><g data-body></g><g data-eyes></g>${PARTS.map((p) => `<g data-${p}="1"></g>`).join("")}</svg>`
  document.body.append(el)
  return el
}
/** Where the drawing is cut, and the top of the head and the bottom of the eyes at height 0 (drawn 20 higher up). */
const LINE = 99
const HEAD = 21 - 20
const EYES_END = 62 - 20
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
    vi.restoreAllMocks() // first: a spy left on the animation clock stops every later test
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

  it("holds the baaja up while it blows, then puts it away", () => {
    const horn = () => el.querySelector("[data-horn]")!
    const size = () => Number(/scale\(([\d.]+)\)/.exec(horn().getAttribute("transform")!)![1])
    engine.feel(4)
    expect(horn().getAttribute("display")).toBe("none")
    engine.toot(450)
    vi.advanceTimersByTime(300)
    expect(size()).toBeGreaterThan(1)
    engine.toot(600) // again before the first is over: it never goes down in between
    for (let i = 0; i < 9; i++) {
      vi.advanceTimersByTime(60)
      expect(size()).toBeGreaterThan(0.9)
    }
    vi.advanceTimersByTime(900)
    expect(horn().getAttribute("display")).toBe("none")
  })

  it("keeps its crown on while it blows the baaja", () => {
    const crown = () => el.querySelector("[data-crown]")!.getAttribute("display")
    engine.feel(5)
    expect(crown()).toBe("none")
    engine.feel(ROYAL)
    engine.toot(600)
    vi.advanceTimersByTime(500)
    expect(crown()).toBe("inline")
    vi.advanceTimersByTime(1500)
    expect(crown()).toBe("inline")
  })

  it("dances to both sides, then stands straight again", () => {
    const turn = () => Number(/rotate\(([\d.-]+)\)/.exec(el.querySelector("[data-peek]")!.getAttribute("transform")!)![1])
    engine.feel(5)
    vi.advanceTimersByTime(1500)
    engine.dance(5)
    const turns = Array.from({ length: 70 }, () => (vi.advanceTimersByTime(16), turn()))
    expect(Math.max(...turns)).toBeGreaterThan(5)
    expect(Math.min(...turns)).toBeLessThan(-5)
    vi.advanceTimersByTime(1000)
    expect(turn()).toBe(0)
  })

  it("hands the dance to the browser on a very slow device, and draws nothing itself", () => {
    engine.feel(5)
    vi.advanceTimersByTime(300)
    engine.calm()
    expect(height(el)).toBeCloseTo(MOODS[5].peek, 1)
    const draw = vi.spyOn(window, "requestAnimationFrame")
    const move = vi.spyOn(Element.prototype, "animate")
    engine.toot(400)
    engine.dance(4)
    expect(move).toHaveBeenCalledTimes(1)
    expect(draw).not.toHaveBeenCalled()
    expect(el.querySelector("[data-horn]")!.getAttribute("display")).toBe("inline")
  })

  it("never shows the white of an eye at the line it peeks over", () => {
    for (const mood of Object.values(MOODS)) expect(EYES_END + mood.peek).toBeLessThan(LINE)
  })

  it("sits higher with every better rating and every stamp", () => {
    const ratings = [MOODS[1], MOODS[2], MOODS[3], MOODS[4], MOODS[5]].map((m) => m.peek)
    const stamps = Array.from({ length: 9 }, (_, n) => stampMood(n, 8).peek)
    for (const heights of [ratings, stamps]) {
      expect(heights[0]).toBe(34)
      heights.slice(1).forEach((h, i) => expect(h).toBeLessThan(heights[i]!))
    }
  })

  it("is out of sight before it rises and when it is tapped", () => {
    expect(HEAD + height(el)).toBeGreaterThan(LINE)
    engine.feel(4)
    vi.advanceTimersByTime(1500)
    expect(HEAD + height(el)).toBeLessThan(LINE)
    el.click()
    vi.advanceTimersByTime(400)
    expect(HEAD + height(el)).toBeGreaterThan(LINE - 3)
  })
})
