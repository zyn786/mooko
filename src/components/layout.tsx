import type { ComponentPropsWithoutRef, ElementType } from "react"
import { cn } from "cn"

/**
 * Shared layout primitives (docs/audit/spacing-report.md). Use these instead of hand-written
 * max-widths, page padding and section spacing, so every page lines up the same way.
 *
 * Spacing scale (Tailwind steps): 1=4px 2=8px 3=12px 4=16px 6=24px 8=32px 12=48px 16=64px.
 * Allowed extras from the brief: 0.5=2px (optical nudges), 1.5=6px (label/helper gaps),
 * 5=20px (card and button padding).
 */

const WIDTHS = {
  /** Marketing and public content: ~1120px. */
  content: "max-w-[70rem]",
  /** Owner dashboard and Super Admin: 1280px. */
  dashboard: "max-w-7xl",
  /** Guest page column on large screens: 560px. */
  guest: "max-w-[35rem]",
  /** Long-form reading: 65–75 characters per line. */
  prose: "max-w-prose",
  /** Forms on desktop: at most 560px. */
  form: "max-w-[35rem]",
} as const

type Polymorphic<T extends ElementType> = { as?: T } & Omit<ComponentPropsWithoutRef<T>, "as">

/** Centred column with the page side padding (16 / 24 / 32px, never under a notch). */
export function Container<T extends ElementType = "div">({
  as,
  size = "content",
  padded = true,
  className,
  ...props
}: Polymorphic<T> & { size?: keyof typeof WIDTHS; padded?: boolean }) {
  const Tag = (as ?? "div") as ElementType
  return <Tag className={cn("mx-auto w-full", WIDTHS[size], padded && "safe-px", className)} {...props} />
}

/** Vertical rhythm between page sections: 32px phones, 48px tablets, 64px desktop. */
export function Section<T extends ElementType = "section">({ as, className, ...props }: Polymorphic<T>) {
  const Tag = (as ?? "section") as ElementType
  return <Tag className={cn("py-8 md:py-12 lg:py-16", className)} {...props} />
}

const GAPS = { 2: "gap-2", 3: "gap-3", 4: "gap-4", 6: "gap-6", 8: "gap-8", 12: "gap-12" } as const

/**
 * Vertical stack with a token gap. Defaults: 24px between groups. Use 2 (8px) for closely
 * related items, 3–4 (12–16px) for a heading and its content or form fields.
 */
export function Stack<T extends ElementType = "div">({
  as,
  gap = 6,
  className,
  ...props
}: Polymorphic<T> & { gap?: keyof typeof GAPS }) {
  const Tag = (as ?? "div") as ElementType
  return <Tag className={cn("flex flex-col", GAPS[gap], className)} {...props} />
}

const COLS = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
} as const

/** Responsive card grid: one column on phones (two for stat tiles), 12px / 16px gaps. */
export function Grid<T extends ElementType = "div">({
  as,
  cols = 3,
  className,
  ...props
}: Polymorphic<T> & { cols?: keyof typeof COLS }) {
  const Tag = (as ?? "div") as ElementType
  return <Tag className={cn("grid gap-3 md:gap-4", COLS[cols], className)} {...props} />
}
