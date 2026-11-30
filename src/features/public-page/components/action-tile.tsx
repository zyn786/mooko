import Link from "next/link"
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import { cn } from "cn"

const tileClass =
  "pressable flex min-h-[6.5rem] w-full flex-col justify-between rounded-2xl bg-white p-4 text-left text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04),0_4px_16px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.04] hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-6"

function TileBody({ icon, label, hint }: { icon: ReactNode; label: string; hint?: string }) {
  return (
    <>
      {icon}
      <span className="mt-3 block min-w-0">
        <span className="block font-heading text-lg leading-tight font-bold">{label}</span>
        {hint ? <span className="mt-0.5 block truncate text-xs font-medium text-muted-foreground">{hint}</span> : null}
      </span>
    </>
  )
}

/** Big, thumb-friendly quick action. Works as <button> (e.g. sheet trigger). */
export const ActionTile = forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<"button"> & { icon: ReactNode; label: string; hint?: string }
>(function ActionTile({ icon, label, hint, className, ...props }, ref) {
  return (
    <button ref={ref} type="button" className={cn(tileClass, className)} {...props}>
      <TileBody icon={icon} label={label} hint={hint} />
    </button>
  )
})

/** Same look, as an in-app link. */
export function ActionLink({
  href,
  icon,
  label,
  hint,
  className,
}: {
  href: string
  icon: ReactNode
  label: string
  hint?: string
  className?: string
}) {
  return (
    <Link href={href} className={cn(tileClass, className)}>
      <TileBody icon={icon} label={label} hint={hint} />
    </Link>
  )
}
