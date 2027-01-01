import { afterEach, describe, expect, it, vi } from "vitest"
import { FANFARE, GRAND, playFanfare } from "@/features/loyalty/fanfare"

/** The stamp lands 0.8 s into the celebration. */
const LANDS = 0.8
const end = (tune: typeof GRAND) => Math.max(...tune.chords.map(([at, length]) => at + length))

describe("fanfare", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("fits the animation: 2.5 seconds for a stamp, 4 for a full card", () => {
    expect(LANDS + end(FANFARE)).toBeLessThan(2.5)
    expect(LANDS + end(FANFARE)).toBeGreaterThan(2.2)
    expect(LANDS + end(GRAND)).toBeLessThan(4)
    expect(LANDS + end(GRAND)).toBeGreaterThan(3.5)
  })

  it("plays one chord after the other, never two at once", () => {
    for (const { chords } of [FANFARE, GRAND]) {
      chords.slice(1).forEach(([at], i) => expect(at).toBeGreaterThanOrEqual(chords[i]![0] + chords[i]![1]))
    }
  })

  it("stays silent until the guest has touched the page", () => {
    const made = vi.fn()
    vi.stubGlobal("AudioContext", made)
    playFanfare(true)()
    expect(made).not.toHaveBeenCalled()
  })
})
