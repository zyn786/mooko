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
          "relative mb-4 w-full rounded-3xl border px-3.5 py-3.5 @xs:px-5 font-heading text-base leading-6 font-bold tracking-tight text-balance break-words text-foreground @xs:text-lg @xs:leading-7 @md:py-4 @md:text-xl @md:leading-8",
          soft ? "border-muted bg-muted text-muted" : "border-input bg-white text-white",
        )}
      >
        <div className="text-foreground">{children}</div>
        {/* The tail leaves the side facing Mooko and ends at its face, which is low: Mooko peeks over the
            edge. The first shape covers the bubble's own border, so both share one outline. */}
        <svg aria-hidden viewBox="-5 -49 24 48" className="pointer-events-none absolute -right-5 bottom-0 h-12 w-6 overflow-visible">
          <path d="M-3.5-44H-.5C0-30 8-16 19-8 11-5 3-8-2.7-14Z" fill="currentColor" />
          <path d="M-.5-44C0-30 8-16 19-8 11-5 3-8-2.7-14" fill="none" strokeLinejoin="round" stroke={soft ? "var(--muted)" : "var(--input)"} />
        </svg>
      </div>
      <Mascot ref={ref} line="none" sleepAfter={sleepAfter} className="mascot-perched" />
    </div>
  )
}
