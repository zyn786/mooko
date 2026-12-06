import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import { ArrowRightIcon } from "lucide-react"
import { cn } from "cn"

const tileClass =
  "group pressable flex min-h-[6rem] w-full flex-col justify-between gap-3 rounded-2xl bg-white p-3.5 text-left text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.06] transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

function TileBody({ icon, label, hint }: { icon: ReactNode; label: string; hint?: string }) {
  return (
    <>
      <span className="flex w-full items-center justify-between gap-2">
        {/* Black circle, white glyph. */}
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-black text-white [&_svg]:size-[1.125rem]">
          {icon}
        </span>
        <ArrowRightIcon
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:text-foreground"
          aria-hidden
        />
      </span>
      <span className="block min-w-0">
        {/* 16px semibold label; a 13px hint only when it says something (area, rating). */}
        <span className="block font-heading text-base leading-tight font-semibold">{label}</span>
        {hint ? <span className="mt-0.5 block truncate text-xs text-muted-foreground">{hint}</span> : null}
      </span>
    </>
  )
}

type TileProps = { icon: ReactNode; label: string; hint?: string }

/** Thumb-friendly quick action as a <button> (e.g. a sheet trigger). */
export const ActionTile = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<"button"> & TileProps>(function ActionTile(
  { icon, label, hint, className, ...props },
  ref,
) {
  return (
    <button ref={ref} type="button" className={cn(tileClass, className)} {...props}>
      <TileBody icon={icon} label={label} hint={hint} />
    </button>
  )
})

/** Same tile as a link (opens in a new tab: Google reviews, maps). */
export function ActionLinkTile({
  icon,
  label,
  hint,
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<"a">, "children"> & TileProps) {
  return (
    <a target="_blank" rel="noopener noreferrer" className={cn(tileClass, className)} {...props}>
      <TileBody icon={icon} label={label} hint={hint} />
    </a>
  )
}
