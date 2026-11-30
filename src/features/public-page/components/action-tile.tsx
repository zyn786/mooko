import Link from "next/link"
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import { cn } from "cn"

const tileClass =
  "flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border bg-white px-2 py-3 text-center text-sm font-medium text-foreground transition-colors hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-6"

/** Big, thumb-friendly action button. Works as <button> (e.g. sheet trigger). */
export const ActionTile = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<"button"> & { icon: ReactNode; label: string; highlight?: boolean }
>(function ActionTile({ icon, label, highlight, className, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(tileClass, highlight && "border-brand-black bg-brand-black text-white hover:bg-brand-black/90 [&_svg]:text-brand-lime", className)}
      {...props}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
})

/** Same look, as an external link. */
export function ActionLink({
  href,
  icon,
  label,
  highlight,
  track,
}: {
  href: string
  icon: ReactNode
  label: string
  highlight?: boolean
  /** Engagement event recorded on click (see Tracker). */
  track?: string
}) {
  const external = /^https?:/.test(href)
  if (href.startsWith("/")) {
    return (
      <Link
        href={href}
        data-track={track}
        className={cn(tileClass, highlight && "border-brand-black bg-brand-black text-white hover:bg-brand-black/90 [&_svg]:text-brand-lime")}
      >
        {icon}
        <span>{label}</span>
      </Link>
    )
  }
  return (
    <a
      href={href}
      data-track={track}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn(tileClass, highlight && "border-brand-black bg-brand-black text-white hover:bg-brand-black/90 [&_svg]:text-brand-lime")}
    >
      {icon}
      <span>{label}</span>
    </a>
  )
}
