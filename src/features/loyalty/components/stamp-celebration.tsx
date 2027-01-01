"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { CoffeeIcon, GiftIcon, Share2Icon } from "lucide-react"
import { CUTE, ROYAL, showMascot } from "@/components/mascot/engine"
import { Mascot, type MascotHandle } from "@/components/mascot/mascot"
import { stampColumns, type Celebration } from "../card-snapshot"
import { CelebrationEffects, ROCKETS } from "../celebration-effects"
import { honk, playFanfare } from "../fanfare"
import "./stamp-celebration.css"

/** Everything that plays by itself is over by now; after this a tap beside the card closes it. */
const SHOW = 2500
const GRAND_SHOW = 4000
/** From opening to the stamp landing on its slot. */
const LANDS = 800
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const middle = (el: Element) => {
  const box = el.getBoundingClientRect()
  return [box.left + box.width / 2, box.top + box.height / 2] as const
}

/** Mooko blows its baaja: confetti and music notes fly out of the horn. */
function blow(stage: HTMLElement, effects: CelebrationEffects | null, mascot: MascotHandle | null, ms: number, count: number) {
  mascot?.toot(ms)
  if (!effects) return
  // The horn needs a moment to come up before anything can fly out of it.
  return window.setTimeout(() => {
    const bell = stage.querySelector("[data-bell]")
    if (!bell) return
    const [x, y] = middle(bell)
    effects.confetti(x, y, count, -35, 80, 0.75, 550)
    effects.notes(x, y)
  }, 110)
}

/**
 * Staff added a stamp: it drops onto its slot, the number rolls over, and Mooko dances and blows its
 * baaja twice, with a fanfare. About 2.5 seconds; a full card gets a crown, drums, fireworks and 4.
 * Never in the way: every button works from the start. The guest can join in by tapping Mooko (another
 * toot and a few steps, on a full card with fireworks), the stamps, or around the card. With reduced
 * motion the finished card is simply there.
 */
export function StampCelebration({
  news,
  total,
  title,
  onClose,
  onShare,
}: {
  news: Celebration
  total: number
  title: string
  onClose: () => void
  onShare: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const drop = useRef<HTMLSpanElement>(null)
  const before = useRef<HTMLSpanElement>(null)
  const after = useRef<HTMLSpanElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const mascot = useRef<MascotHandle>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  /** Nothing flies with reduced motion: then it stays null. */
  const effects = useRef<CelebrationEffects>(null)
  const playing = useRef(false)
  const rocket = useRef(0)
  const [joined, setJoined] = useState(false)
  const { stamps, full } = news

  useEffect(() => {
    const stage = dialog.current!
    if (!stage.open) stage.showModal()
    stage.focus()
    const scroll = document.documentElement.style.overflow
    document.documentElement.style.overflow = "hidden"
    const [stamp, old, next] = [drop.current!, before.current!, after.current!]
    if (still()) {
      old.hidden = true
      mascot.current?.feel(full ? ROYAL : CUTE)
      const quiet = playFanfare(full)
      return () => {
        quiet()
        document.documentElement.style.overflow = scroll
      }
    }
    const fx = (effects.current = new CelebrationEffects(canvas.current!, LANDS, () => mascot.current?.calm()))
    const timers: (number | undefined)[] = []
    const at = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms))
    // Written out ahead, so that nothing has to be prepared at the moment it lands.
    const hush = playFanfare(full, LANDS / 1000)
    playing.current = true
    at(full ? GRAND_SHOW : SHOW, () => (playing.current = false))
    mascot.current?.feel(4)
    showMascot(innerWidth / 2, 0) // it sees the stamp coming
    next.style.opacity = "0"
    const fall = stamp.animate(
      [
        { opacity: 0, transform: "translateY(-70vh) scale(3) rotate(-40deg)", easing: "cubic-bezier(.5, 0, .9, .5)" },
        { opacity: 1, transform: "translateY(-30vh) scale(2.4) rotate(-20deg)", offset: 0.4, easing: "cubic-bezier(.6, 0, 1, .7)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 480, delay: LANDS - 480, fill: "backwards" },
    )
    const line = heading.current!.animate(
      [{ opacity: 0, transform: "translateY(12px) scale(.94)" }, { opacity: 1, transform: "translateY(-2px) scale(1.03)", offset: 0.6 }, { opacity: 1, transform: "none" }],
      { duration: 380, delay: 880, easing: "ease-out", fill: "backwards" },
    )
    // Now it lands. Everything below counts from there.
    fall.onfinish = () => {
      // Measured first: asking for a place after a change makes the browser lay everything out again.
      const [x, y] = middle(stamp.parentElement!)
      const size = stamp.parentElement!.offsetWidth
      navigator.vibrate?.([14, 40, 20])
      stamp.animate(
        [{ transform: "scale(1.25, .72)" }, { transform: "scale(.92, 1.1)" }, { transform: "scale(1.05, .97)" }, { transform: "none" }],
        { duration: 380, easing: "ease-out" },
      )
      panel.current!.animate(
        [
          { transform: "none" },
          { transform: "translateY(12px) rotate(-1.6deg)" },
          { transform: "translateY(-5px) rotate(1deg)" },
          { transform: "translateY(2px) rotate(-.4deg)" },
          { transform: "none" },
        ],
        { duration: 420, easing: "ease-out" },
      )
      const roll: KeyframeAnimationOptions = { easing: "cubic-bezier(.2, .8, .2, 1)", duration: 350, fill: "both" }
      old.animate([{ transform: "none" }, { transform: "translateY(-110%)" }], roll)
      next.style.opacity = "1"
      next.animate([{ transform: "translateY(110%)" }, { transform: "none" }], roll)
      mascot.current?.feel(CUTE)
      mascot.current?.react(5)
      showMascot(x, y)
      fx.rings(x, y, size / 2)
      fx.confetti(x, y, 26, 0, 360)
      if (!full) {
        // The horn is up for the fanfare's short notes, then blows the long one.
        at(60, () => {
          timers.push(blow(stage, fx, mascot.current, 700, 10))
          mascot.current?.dance(6)
        })
        at(720, () => timers.push(blow(stage, fx, mascot.current, 580, 16)))
        // The next slot nods: that one is next.
        at(1200, () =>
          panel.current?.querySelectorAll("[data-slot]")[stamps]?.animate(
            [{ transform: "none" }, { transform: "scale(1.16)" }, { transform: "none" }],
            { duration: 450, easing: "ease-in-out" },
          ),
        )
        return
      }
      // A full card: a big dance, a blow on every note of the grand fanfare, then a crown on the last one,
      // while the stamps do a wave and confetti comes in from both sides.
      for (const [when, ms, count] of [[60, 420, 10], [400, 300, 0], [540, 300, 0], [700, 420, 10], [1040, 440, 0], [1400, 1150, 18]] as const) {
        at(when, () => timers.push(blow(stage, fx, mascot.current, ms, count)))
      }
      at(100, () => mascot.current?.dance(12, 1.5))
      const finale = (power: number, life: number) => {
        panel.current?.querySelectorAll("[data-stamped]").forEach((el, i) =>
          el.animate(
            [{ transform: "none" }, { transform: "translateY(-14px) rotate(-12deg) scale(1.12)" }, { transform: "none" }],
            { duration: 420, delay: i * (900 / stamps), easing: "ease-in-out" },
          ),
        )
        fx.confetti(0, innerHeight * 0.75, 30, -55, 50, power, life)
        fx.confetti(innerWidth, innerHeight * 0.75, 30, -125, 50, power, life)
      }
      at(280, () => finale(1.2, 900))
      for (const rocket of ROCKETS) at(rocket[0], () => fx.firework(rocket))
      at(1420, () => {
        navigator.vibrate?.([20, 50, 60])
        mascot.current?.feel(ROYAL)
        mascot.current?.toot(1150)
        finale(1.7, 1400)
      })
    }
    return () => {
      timers.forEach(clearTimeout)
      fall.onfinish = null
      fall.cancel()
      line.cancel()
      playing.current = false
      hush()
      next.style.opacity = ""
      document.documentElement.style.overflow = scroll
      fx.destroy()
      effects.current = null
    }
  }, [stamps, full])

  const toot = () => {
    setJoined(true)
    navigator.vibrate?.([10, 30, 30])
    blow(dialog.current!, effects.current, mascot.current, 450, 12)
    mascot.current?.dance(4)
    // On a full card every tap sends up two rockets, the next ones each time.
    if (full) for (let i = 0; i < 2; i++) effects.current?.firework(ROCKETS[rocket.current++ % ROCKETS.length]!)
    honk()
  }
  /** A tapped stamp jumps, an empty slot only nods. */
  const tapSlot = (target: EventTarget) => {
    const slot = target instanceof Element && target.closest("[data-slot]")
    if (!slot || still()) return
    const stamp = slot.querySelector("[data-stamped]")
    const [x, y] = middle(slot)
    navigator.vibrate?.(8)
    if (!stamp) return void slot.animate([{ transform: "none" }, { transform: "scale(.9)" }, { transform: "none" }], { duration: 220, easing: "ease-out" })
    stamp.animate(
      [{ transform: "none" }, { transform: "translateY(-16px) rotate(-14deg) scale(1.15)" }, { transform: "scale(1.08, .9)" }, { transform: "none" }],
      { duration: 420, easing: "ease-out" },
    )
    effects.current?.confetti(x, y, 7, 0, 360, 0.4, 400)
  }

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-labelledby="celebrate-title"
      onClose={onClose}
      onClick={(e) => {
        if (panel.current?.contains(e.target as Node)) return
        // Mid-show a tap beside the card joins in; a guest tapping along would only close it by accident.
        if (playing.current) effects.current?.confetti(e.clientX, e.clientY, 14, 0, 360, 0.6, 500)
        else dialog.current?.close()
      }}
      className="celebrate"
    >
      <canvas ref={canvas} aria-hidden className="celebrate-canvas" />
      <div className="flex size-full flex-col items-center justify-center px-5 pt-28 pb-4">
        <div ref={panel} className="celebrate-panel relative w-full max-w-xs">
          <div aria-hidden onClick={toot}>
            <Mascot ref={mascot} line="none" rises baaja />
            {joined ? null : <span className="celebrate-hint" style={{ "--after": `${full ? GRAND_SHOW : SHOW}ms` } as CSSProperties}>Tap me!</span>}
          </div>
          <div className="relative max-h-[calc(100dvh-9rem)] overflow-x-hidden overflow-y-auto rounded-3xl bg-white p-5 text-center text-foreground">
            <p aria-hidden className="flex items-baseline justify-center gap-1 font-heading text-[2.75rem] leading-[3.25rem] font-bold tabular-nums">
              <span className="relative inline-block overflow-hidden">
                <span ref={before} className="absolute inset-0">
                  {stamps - 1}
                </span>
                <span ref={after} className="block">
                  {stamps}
                </span>
              </span>
              <span className="text-lg text-muted-foreground">/ {total}</span>
            </p>
            <div aria-hidden onClick={(e) => tapSlot(e.target)} className="mt-3 grid gap-2.5" style={{ gridTemplateColumns: `repeat(${stampColumns(total)}, minmax(0, 1fr))` }}>
              {Array.from({ length: total }, (_, i) => {
                const last = i === total - 1
                return (
                  <span
                    key={i}
                    data-slot
                    className="relative grid aspect-square place-items-center rounded-full border border-dashed border-input text-[0.8125rem] font-medium text-muted-foreground"
                  >
                    {last ? <GiftIcon className="size-5" /> : i + 1}
                    {i < stamps ? (
                      <span
                        data-stamped
                        ref={i === stamps - 1 ? drop : undefined}
                        className="absolute -inset-px z-10 grid place-items-center rounded-full bg-brand-lime text-brand-black"
                      >
                        {last ? <GiftIcon className="size-1/2" /> : <CoffeeIcon className="size-1/2" />}
                      </span>
                    ) : null}
                  </span>
                )
              })}
            </div>
            <h2 ref={heading} id="celebrate-title" className="mt-4 font-heading text-lg leading-6 font-semibold tracking-tight text-balance break-words">
              <span className="sr-only">
                Stamp {stamps} of {total}.{" "}
              </span>
              {title}
            </h2>
            <div className="mt-4 grid gap-2">
              {full ? (
                <button type="button" onClick={() => dialog.current?.close()} className="pressable h-12 rounded-full bg-brand-lime font-semibold text-brand-black">
                  Show my reward
                </button>
              ) : null}
              <button
                type="button"
                onClick={onShare}
                className={
                  full
                    ? "pressable inline-flex h-12 items-center justify-center gap-2 rounded-full border border-input font-semibold"
                    : "pressable inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-lime font-semibold text-brand-black"
                }
              >
                <Share2Icon className="size-5" aria-hidden />
                Share my card
              </button>
              {full ? null : (
                <button type="button" onClick={() => dialog.current?.close()} className="pressable h-11 rounded-full text-sm font-medium">
                  Back to my card
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}
