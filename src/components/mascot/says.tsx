"use client"

import type { ReactNode, Ref } from "react"
import { cn } from "cn"
import { Mascot, type MascotHandle } from "./mascot"

const MARKER = "inline-block max-w-full rounded-lg bg-brand-lime px-1.5 py-0.5 @xs:px-2 text-brand-black"

/**
 * What Mooko says, with the reward on lime. A sentence that ends with the reward is two
 * lines: how many are left, small, and the reward, large.
 */
export function Marked({ text, mark }: { text: string; mark: string | null | undefined }) {
  const at = mark ? text.toLowerCase().indexOf(mark.toLowerCase()) : -1
  if (!mark || at < 0) return text
  const before = text.slice(0, at)
  const after = text.slice(at + mark.length)
  const marked = text.slice(at, at + mark.length)
  if (!before || after) {
    return (
      <>
        {before}
        <mark className={MARKER}>{marked}</mark>
        {after}
      </>
    )
  }
  return (
    <>
      <span className="block text-[0.8125rem] leading-5 font-semibold tracking-normal text-muted-foreground tabular-nums @xs:text-sm @md:text-base @md:leading-6">
        {before}
      </span>
      <span className="mt-1 -ml-0.5 block leading-tight font-extrabold @xs:text-[1.15em]">
        <mark className={MARKER}>{`${marked[0].toUpperCase()}${marked.slice(1)}`}</mark>
      </span>
    </>
  )
}

/**
 * Mooko sitting on the edge of whatever comes next (give that `relative z-10`), with a speech bubble
 * beside it. Must be inside an `@container`, which sets Mooko's size.
 */
export function MascotSays({
  ref,
  sleepAfter,
  soft = false,
  children,
}: {
  ref?: Ref<MascotHandle>
  sleepAfter?: number
  /** On a white surface: a filled bubble, which an outlined white one would not stand out from. */
  soft?: boolean
  children: ReactNode
}) {
  return (
    <div className="mascot-row">
      <div
        className={cn(
          // What Mooko says is the heading of its block: the largest text there.
          "relative mb-4 rounded-3xl rounded-br-none border px-3.5 py-3.5 @xs:px-5 font-heading text-base leading-6 font-bold tracking-tight text-balance break-words text-foreground @xs:text-lg @xs:leading-7 @md:py-4 @md:text-xl @md:leading-8",
          soft ? "w-full border-muted bg-muted text-muted" : "ml-auto w-fit bg-white text-white",
        )}
      >
        <div className="text-foreground">{children}</div>
        {/* The tail grows out of the corner nearest Mooko and curves down to it. Drawn over the
            bubble's own corner, so bubble and tail share one outline. */}
        <svg aria-hidden viewBox="-17 -3 32 32" className="pointer-events-none absolute -right-4 -bottom-2 size-8 overflow-visible">
          <path
            d="M-.5-3C0 8 5 17 15 24 5 26-5 25-15 21.5"
            fill="currentColor"
            className={soft ? "stroke-muted" : "stroke-border"}
          />
        </svg>
      </div>
      <Mascot ref={ref} line="none" sleepAfter={sleepAfter} className="mascot-perched" />
    </div>
  )
}
