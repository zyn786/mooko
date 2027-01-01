"use client"

import { CheckIcon } from "lucide-react"
import { cn } from "cn"
import type { SetupStep } from "../profile-view"

/** Scrolls to a field of the profile and puts the cursor in it. */
export function jumpTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  el.scrollIntoView({ block: "center", behavior: calm ? "instant" : "smooth" })
  const control = el.matches("input") ? el : el.querySelector<HTMLElement>("button, input, a")
  control?.focus({ preventScroll: true })
}

/** What the profile has and what is missing. A tap goes to that field. */
export function SetupSteps({ steps }: { steps: SetupStep[] }) {
  const done = steps.filter((s) => s.done).length
  return (
    <section aria-labelledby="profile-setup" className="grid gap-3 rounded-2xl border bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="profile-setup" className="font-heading font-semibold tracking-tight">
          Profile setup
        </h2>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold tabular-nums">
          {done} of {steps.length}
        </span>
      </div>
      <ol className="flex gap-1 sm:gap-2">
        {steps.map((s, i) => (
          <li key={s.key} className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => jumpTo(`me-${s.key}`)}
              className="pressable grid w-full justify-items-center gap-1.5 rounded-xl pb-1.5 text-center hover:bg-muted"
            >
              <span aria-hidden className={cn("mb-1 h-1.5 w-full rounded-full", s.done ? "bg-brand-lime" : "bg-muted")} />
              <span
                aria-hidden
                className={cn(
                  "grid size-7 place-items-center rounded-full text-xs",
                  s.done ? "bg-brand-lime text-brand-black" : "border border-dashed border-input text-muted-foreground",
                )}
              >
                {s.done ? <CheckIcon className="size-4" /> : i + 1}
              </span>
              <span className={cn("text-xs", s.done ? "font-medium" : "text-muted-foreground")}>
                {s.label}
                <span className="sr-only">{s.done ? " (done)" : " (not yet)"}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
