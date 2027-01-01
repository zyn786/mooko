"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { CoffeeIcon, GiftIcon, Share2Icon } from "lucide-react"
import { CUTE, ROYAL, showMascot } from "@/components/mascot/engine"
import { Mascot, type MascotHandle } from "@/components/mascot/mascot"
import { stampColumns, type Celebration } from "../card-snapshot"
import { honk, playFanfare } from "../fanfare"
import "./stamp-celebration.css"

/** Everything that plays by itself is over by now; after this a tap beside the card closes it. */
const SHOW = 2500
const GRAND_SHOW = 4000
const MAX_BITS = 200
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const middle = (el: Element) => {
  const box = el.getBoundingClientRect()
  return [box.left + box.width / 2, box.top + box.height / 2] as const
}

/** How many more pieces fit, for a guest who keeps tapping. */
const room = (stage: HTMLElement) => MAX_BITS - stage.querySelectorAll(".celebrate-bit").length

/** Shoots `count` pieces from a point; each is gone after `life` + 300 ms. Angles in degrees; a spread of 360 is every direction. */
function confetti(stage: HTMLElement, x: number, y: number, count: number, angle: number, spread: number, power = 1, life = 1100) {
  count = Math.min(count, room(stage))
  for (let i = 0; i < count; i++) {
    const kind = i % 4
    const at = ((angle + (spread === 360 ? (i / count) * 360 : (Math.random() - 0.5) * spread)) * Math.PI) / 180
    const far = (110 + Math.random() * 170) * power
    const [dx, dy, turn] = [Math.cos(at) * far, Math.sin(at) * far, (Math.random() - 0.5) * 900]
    const bit = document.createElement("span")
    bit.className = "celebrate-bit"
    Object.assign(bit.style, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${[8, 14, 12, 10][kind]}px`,
      height: `${[8, 6, 12, 5][kind]}px`,
      ...(kind === 2 ? { border: "3px solid #C7F36B" } : { background: ["#FFFFFF", "#C7F36B", "", "#8CBF35"][kind] }),
    })
    stage.append(bit)
    bit.animate(
      [
        { transform: "translate(-50%, -50%) scale(.3)", opacity: 1, easing: "cubic-bezier(.1, .7, .4, 1)" },
        { transform: `translate(${dx}px, ${dy}px) rotate(${turn * 0.6}deg)`, opacity: 1, offset: 0.4, easing: "cubic-bezier(.5, 0, .9, .6)" },
        { transform: `translate(${dx * 1.25}px, ${dy + 260}px) rotate(${turn}deg) scale(.8)`, opacity: 0 },
      ],
      { duration: life + Math.random() * 300, fill: "both" },
    ).onfinish = () => bit.remove()
  }
}

const NOTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'

/** Mooko blows its baaja: confetti and music notes fly out of the horn. */
function blow(stage: HTMLElement, mascot: MascotHandle | null, ms: number, count: number) {
  mascot?.toot(ms)
  if (still()) return
  // The horn needs a moment to come up before anything can fly out of it.
  return window.setTimeout(() => {
    const bell = stage.querySelector("[data-bell]")
    if (!bell || room(stage) <= 0) return
    const [x, y] = middle(bell)
    confetti(stage, x, y, count, -35, 80, 0.75, 550)
    for (const [dx, dy, delay] of [[34, -74, 0], [68, -38, 90]] as const) {
      const note = document.createElement("span")
      note.className = "celebrate-bit celebrate-note"
      note.innerHTML = NOTE
      Object.assign(note.style, { left: `${x}px`, top: `${y}px` })
      stage.append(note)
      note.animate(
        [
          { transform: "translate(-50%, -50%) scale(.2) rotate(-20deg)", opacity: 0 },
          { transform: `translate(${dx * 0.5}px, ${dy * 0.6}px) scale(1.1) rotate(12deg)`, opacity: 1, offset: 0.4 },
          { transform: `translate(${dx}px, ${dy}px) scale(.9) rotate(-10deg)`, opacity: 0 },
        ],
        { duration: 750, delay, easing: "cubic-bezier(.2, 0, 0, 1)", fill: "both" },
      ).onfinish = () => note.remove()
    }
  }, 110)
}

/**
 * Staff added a stamp: it drops onto its slot, the number rolls over, and Mooko dances and blows its baaja twice.
 * With a fanfare, about 2.5 seconds; a full card gets a crown, drums and 4 seconds. Never in the way: every button works from the start. The guest can join in by
 * tapping Mooko (another toot and a few steps), the stamps, or around the card. With reduced motion the finished card
 * is simply there.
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
  const playing = useRef(false)
  const [joined, setJoined] = useState(false)
  const { stamps, full } = news

  useEffect(() => {
    const stage = dialog.current!
    if (!stage.open) stage.showModal()
    stage.focus()
    const [stamp, old, next] = [drop.current!, before.current!, after.current!]
    if (still()) {
      old.hidden = true
      mascot.current?.feel(full ? ROYAL : CUTE)
      return playFanfare(full)
    }
    const timers: (number | undefined)[] = []
    const at = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms))
    let hush = () => {}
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
      { duration: 480, delay: 320, fill: "backwards" },
    )
    const line = heading.current!.animate(
      [{ opacity: 0, transform: "translateY(12px) scale(.94)" }, { opacity: 1, transform: "translateY(-2px) scale(1.03)", offset: 0.6 }, { opacity: 1, transform: "none" }],
      { duration: 380, delay: 880, easing: "ease-out", fill: "backwards" },
    )
    // At 0.8 s it lands. Everything below counts from there.
    fall.onfinish = () => {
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
      for (const delay of [0, 110]) {
        const ring = document.createElement("span")
        ring.className = "celebrate-ring"
        stamp.parentElement!.append(ring)
        ring.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(3.2)", opacity: 0 }], {
          duration: 620,
          delay,
          easing: "cubic-bezier(.1, .7, .3, 1)",
          fill: "both",
        }).onfinish = () => ring.remove()
      }
      const roll: KeyframeAnimationOptions = { easing: "cubic-bezier(.2, .8, .2, 1)", duration: 350, fill: "both" }
      old.animate([{ transform: "none" }, { transform: "translateY(-110%)" }], roll)
      next.style.opacity = "1"
      next.animate([{ transform: "translateY(110%)" }, { transform: "none" }], roll)
      hush = playFanfare(full)
      mascot.current?.feel(CUTE)
      mascot.current?.react(5)
      const [x, y] = middle(stamp)
      showMascot(x, y)
      confetti(stage, x, y, 26, 0, 360)
      if (!full) {
        // The horn is up for the fanfare's short notes, then blows the long one.
        at(60, () => {
          timers.push(blow(stage, mascot.current, 700, 10))
          mascot.current?.dance(6)
        })
        at(720, () => timers.push(blow(stage, mascot.current, 580, 16)))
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
        at(when, () => timers.push(blow(stage, mascot.current, ms, count)))
      }
      at(100, () => mascot.current?.dance(12, 1.5))
      const finale = (power: number, life: number) => {
        panel.current?.querySelectorAll("[data-stamped]").forEach((el, i) =>
          el.animate(
            [{ transform: "none" }, { transform: "translateY(-14px) rotate(-12deg) scale(1.12)" }, { transform: "none" }],
            { duration: 420, delay: i * (900 / stamps), easing: "ease-in-out" },
          ),
        )
        confetti(stage, 0, innerHeight * 0.75, 30, -55, 50, power, life)
        confetti(stage, innerWidth, innerHeight * 0.75, 30, -125, 50, power, life)
      }
      at(280, () => finale(1.2, 900))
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
      stage.querySelectorAll(".celebrate-bit, .celebrate-ring").forEach((el) => el.remove())
    }
  }, [stamps, full])

  const toot = () => {
    setJoined(true)
    navigator.vibrate?.([10, 30, 30])
    blow(dialog.current!, mascot.current, 450, 12)
    mascot.current?.dance(4)
    honk()
  }
  /** A tapped stamp jumps, an empty slot only nods. */
  const tapSlot = (target: EventTarget) => {
    const slot = target instanceof Element && target.closest("[data-slot]")
    if (!slot || still()) return
    const stamp = slot.querySelector("[data-stamped]")
    navigator.vibrate?.(8)
    if (!stamp) return void slot.animate([{ transform: "none" }, { transform: "scale(.9)" }, { transform: "none" }], { duration: 220, easing: "ease-out" })
    stamp.animate(
      [{ transform: "none" }, { transform: "translateY(-16px) rotate(-14deg) scale(1.15)" }, { transform: "scale(1.08, .9)" }, { transform: "none" }],
      { duration: 420, easing: "ease-out" },
    )
    confetti(dialog.current!, ...middle(slot), 7, 0, 360, 0.4, 400)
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
        if (playing.current) confetti(dialog.current!, e.clientX, e.clientY, 14, 0, 360, 0.6, 500)
        else dialog.current?.close()
      }}
      className="celebrate"
    >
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
