"use client"

import { useEffect, useRef } from "react"
import { CoffeeIcon, GiftIcon, Share2Icon } from "lucide-react"
import { Mascot, type MascotHandle } from "@/components/mascot/mascot"
import { stampColumns, type Celebration } from "../card-snapshot"
import "./stamp-celebration.css"

/** Shoots `count` pieces from a point. Angles in degrees; a spread of 360 is every direction. */
function confetti(stage: HTMLElement, x: number, y: number, count: number, angle: number, spread: number, power = 1) {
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
      { duration: 1300 + Math.random() * 700, fill: "both" },
    ).onfinish = () => bit.remove()
  }
}

/**
 * Staff added a stamp: it drops onto its slot while Mooko watches, the number rolls over and confetti
 * flies. With reduced motion the finished card is simply there.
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
  const mascot = useRef<MascotHandle>(null)
  const { stamps, full } = news

  useEffect(() => {
    const stage = dialog.current!
    if (!stage.open) stage.showModal()
    stage.focus()
    const [stamp, old, next] = [drop.current!, before.current!, after.current!]
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      old.hidden = true
      mascot.current?.feel(5)
      return
    }
    const timers: number[] = []
    mascot.current?.feel(4)
    next.style.opacity = "0"
    const fall = stamp.animate(
      [
        { opacity: 0, transform: "translateY(-70vh) scale(3) rotate(-40deg)", easing: "cubic-bezier(.5, 0, .9, .5)" },
        { opacity: 1, transform: "translateY(-30vh) scale(2.4) rotate(-20deg)", offset: 0.4, easing: "cubic-bezier(.6, 0, 1, .7)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 560, delay: 480, fill: "backwards" },
    )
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
      mascot.current?.feel(5)
      mascot.current?.react(5)
      const at = stamp.getBoundingClientRect()
      confetti(stage, at.left + at.width / 2, at.top + at.height / 2, 26, 0, 360)
      if (!full) return
      // A full card: the stamps do a wave and confetti comes in from both sides.
      timers.push(
        window.setTimeout(() => {
          panel.current?.querySelectorAll("[data-stamped]").forEach((el, i) =>
            el.animate(
              [{ transform: "none" }, { transform: "translateY(-14px) rotate(-12deg) scale(1.12)" }, { transform: "none" }],
              { duration: 420, delay: i * 70, easing: "ease-in-out" },
            ),
          )
          confetti(stage, 0, innerHeight * 0.75, 30, -55, 50, 1.5)
          confetti(stage, innerWidth, innerHeight * 0.75, 30, -125, 50, 1.5)
          mascot.current?.react(4)
        }, 520),
      )
    }
    return () => {
      timers.forEach(clearTimeout)
      fall.onfinish = null
      fall.cancel()
      next.style.opacity = ""
      stage.querySelectorAll(".celebrate-bit, .celebrate-ring").forEach((el) => el.remove())
    }
  }, [stamps, full])

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-labelledby="celebrate-title"
      onClose={onClose}
      onClick={(e) => {
        if (!panel.current?.contains(e.target as Node)) dialog.current?.close()
      }}
      className="celebrate"
    >
      <div className="flex size-full flex-col items-center justify-center px-5 pt-28 pb-4">
        <div ref={panel} className="celebrate-panel relative w-full max-w-xs">
          <Mascot ref={mascot} line="none" rises />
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
            <div aria-hidden className="mt-3 grid gap-2.5" style={{ gridTemplateColumns: `repeat(${stampColumns(total)}, minmax(0, 1fr))` }}>
              {Array.from({ length: total }, (_, i) => {
                const last = i === total - 1
                return (
                  <span
                    key={i}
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
            <h2 id="celebrate-title" className="mt-4 font-heading text-lg leading-6 font-semibold tracking-tight text-balance break-words">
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
