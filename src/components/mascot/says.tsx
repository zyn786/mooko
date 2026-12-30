"use client"

import type { ReactNode, Ref } from "react"
import { Mascot, type MascotHandle } from "./mascot"

/**
 * Mooko sitting on the edge of whatever comes next (give that `relative z-10`), with a speech bubble
 * beside it. Must be inside an `@container`, which sets Mooko's size.
 */
export function MascotSays({ ref, sleepAfter, children }: { ref?: Ref<MascotHandle>; sleepAfter?: number; children: ReactNode }) {
  return (
    <div className="mascot-row">
      <div className="relative mb-4 w-full rounded-2xl border bg-white px-4 py-3 font-heading text-base leading-[1.375rem] font-semibold tracking-tight text-pretty break-words text-foreground after:absolute after:top-1/2 after:-right-1.5 after:size-3 after:-translate-y-1/2 after:rotate-45 after:rounded-tr-[3px] after:border-t after:border-r after:border-border after:bg-white @md:px-5 @md:py-4 @md:text-lg @md:leading-6">
        {children}
      </div>
      <Mascot ref={ref} line="none" sleepAfter={sleepAfter} className="mascot-perched" />
    </div>
  )
}
