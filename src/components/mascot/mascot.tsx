"use client"

import { useId, useImperativeHandle, useLayoutEffect, useRef, type Ref } from "react"
import { cn } from "cn"
import { MascotEngine } from "./engine"
import "./mascot.css"

export type MascotHandle = Pick<MascotEngine, "feel" | "react" | "blend" | "lookAtRating" | "cheer" | "toot" | "dance" | "calm" | "emote" | "think">

const SIDES = [-1, 1]
const EYES =
  "M37.5 48a14 14 0 1 0 28 0a14 14 0 1 0-28 0M74.5 48a14 14 0 1 0 28 0a14 14 0 1 0-28 0"

/**
 * Mooko: the body is an "m", the eyes are the "oo". Shy, so it peeks over a line and rises as things
 * get better. The body runs on below the line, so its bottom never shows, even mid-jump. Decorative:
 * hidden from screen readers, and everything it reacts to is also said in words.
 */
export function Mascot({
  ref,
  waves = false,
  line = "dark",
  sleepAfter = 0,
  ducks = false,
  rises = false,
  baaja = false,
  className,
}: {
  ref?: Ref<MascotHandle>
  /** Wi-Fi arcs off its shoulder. */
  waves?: boolean
  /** The line it peeks over: on a dark or a light surface, or "none" when it sits on a card's edge. */
  line?: "dark" | "light" | "none"
  /** Dozes off when the guest does nothing for this many milliseconds; 0 = stays awake. */
  sleepAfter?: number
  /** Ducks behind its line while the page scrolls. */
  ducks?: boolean
  /** Comes up from behind its line at the start. */
  rises?: boolean
  /** Has a party horn to blow (`toot`), shiny eyes, rosy cheeks and a crown for big days. */
  baaja?: boolean
  className?: string
}) {
  const id = useId().replace(/\W/g, "")
  const root = useRef<HTMLDivElement>(null)
  const engine = useRef<MascotEngine | null>(null)

  useLayoutEffect(() => {
    const e = new MascotEngine(root.current!, { sleepAfter, ducks, rises, baaja })
    engine.current = e
    return () => e.destroy()
  }, [sleepAfter, ducks, rises, baaja])
  useImperativeHandle(ref, () => engine.current!, [])

  return (
    // data-no-swipe: stroking Mooko must not open the menu.
    <div ref={root} aria-hidden data-no-swipe className={cn("mascot", className)}>
      <svg viewBox="0 -14 140 116">
        <defs>
          <clipPath id={`${id}t`}>
            <path d="M-60-90h260V99H-60z" />
          </clipPath>
          <clipPath id={`${id}e`}>
            <path d={EYES} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id}t)`}>
          <g data-body className="mascot-body">
            <g data-peek transform="translate(70 144) translate(-70 -130)">
              {waves ? (
                <g className="mascot-waves" transform="translate(108 26) rotate(42)">
                  <path d="M-5-4a7 7 0 0 1 10 0" />
                  <path d="M-8.5-8.5a12 12 0 0 1 17 0" />
                  <path d="M-12-13a17 17 0 0 1 24 0" />
                </g>
              ) : null}
              <path d="M26 46a25 25 0 0 1 44-16a25 25 0 0 1 44 16V170H26z" fill="#C7F36B" />
              {baaja ? (
                <g data-crown display="none">
                  <path d="M45 31L41 6L56 17L70 1L84 17L99 6L95 31Q70 36 45 31z" fill="#F5B83D" stroke="#F5B83D" strokeWidth="3" strokeLinejoin="round" />
                  <path d="M45 27.5Q70 32.5 95 27.5" fill="none" stroke="#111" strokeWidth="2" strokeOpacity="0.25" />
                  <path d="M70 15l4 5-4 5-4-5z" fill="#fff" />
                </g>
              ) : null}
              <g data-turn>
                <g data-eyes className="mascot-eyes">
                  <g clipPath={`url(#${id}e)`}>
                    <path d="M37 33h66v30H37z" fill="#fff" />
                    {SIDES.map((s) => (
                      <circle key={s} data-pupil={s} r="7" cx={70 + s * 18.5} cy="48" fill="#111" />
                    ))}
                    {baaja ? SIDES.map((s) => <circle key={s} data-glint={s} r="0" fill="#fff" />) : null}
                    <path
                      data-heart
                      display="none"
                      d="M51.5 57c-14-9-9-18-4-17q3 0 4 4q1-4 4-4c5-1 10 8-4 17zM88.5 57c-14-9-9-18-4-17q3 0 4 4q1-4 4-4c5-1 10 8-4 17z"
                      fill="#DC2626"
                    />
                    <g fill="#C7F36B">
                      {SIDES.map((s) => (
                        <path key={s} data-lid={s} d="M-18-44h36v30h-36z" transform={`translate(${70 + s * 18.5} 48)`} />
                      ))}
                      {SIDES.map((s) => (
                        <circle key={s} data-cheek={s} r="20" cx={70 + s * 18.5} cy="82" />
                      ))}
                    </g>
                    <path
                      data-shut
                      display="none"
                      d="M41.5 47q10 11 20 0M78.5 47q10 11 20 0"
                      fill="none"
                      stroke="#111"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </g>
                  {/* Hides the white that shows through at the rim of a half-closed eye. */}
                  <path d={EYES} fill="none" stroke="#C7F36B" strokeWidth="1.6" />
                </g>
                <path
                  data-blush
                  display="none"
                  d="M31.5 65a5.5 4 0 1 0 11 0a5.5 4 0 1 0-11 0M97.5 65a5.5 4 0 1 0 11 0a5.5 4 0 1 0-11 0"
                  fill={baaja ? "#F59A9A" : "#94CC2E"}
                />
                <path
                  data-mouth
                  d="M65 70Q70 74 75 70Q70 74 65 70Z"
                  fill="#111"
                  stroke="#111"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {baaja ? (
                  <g data-horn display="none">
                    <path d="M4-2.5L38-5Q49-7 54-14V14Q49 7 38 5L4 2.5z" fill="#fff" />
                    <path d="M12-3.1l7-.5v7.2l-7-.5zM26-4.1l7-.5v9.2l-7-.5z" fill="#8CBF35" />
                    <path d="M0-3.5h5v7H0z" fill="#111" />
                    <ellipse data-bell cx="54" rx="4.5" ry="14" fill="#8CBF35" stroke="#fff" strokeWidth="2" />
                  </g>
                ) : null}
              </g>
            </g>
          </g>
        </g>
        {line === "none" ? null : (
          <path d="M10 100h120" stroke={line === "dark" ? "#4A4A48" : "#111"} strokeWidth="6" strokeLinecap="round" />
        )}
      </svg>
    </div>
  )
}
