import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import { cn } from "cn"

/**
 * One slot of the Quick actions dock on the guest page: a 48px black tile with a lime glyph and a
 * short label and a one-line muted hint under it (network name, area, rating). Each slot is flex-1
 * capped at 25%, so 1–4 slots stay centred on one line at the same size.
 */
const dockClass =
  "group pressable relative flex min-w-0 flex-1 basis-0 max-w-[25%] flex-col items-center gap-1.5 rounded-xl px-0.5 py-0.5 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

function DockBody({ icon, label, hint }: { icon: ReactNode; label: string; hint?: string }) {
  return (
    <>
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-black text-brand-lime transition-[background-color,color,translate] duration-200 group-hover:-translate-y-0.5 group-hover:bg-brand-lime group-hover:text-brand-black motion-reduce:transition-none [&_svg]:size-5">
        {icon}
      </span>
      <span className="flex w-full min-w-0 flex-col gap-0.5">
        <span className="truncate text-xs leading-tight font-semibold tracking-tight text-foreground">{label}</span>
        {/* Always rendered (a space when empty) so every slot keeps the same height. */}
        <span className="min-h-[0.875rem] truncate text-[0.6875rem] leading-tight text-muted-foreground">
          {hint ? (
            <>
              <span className="sr-only">: </span>
              {hint}
            </>
          ) : null}
        </span>
      </span>
    </>
  )
}

type TileProps = { icon: ReactNode; label: string; hint?: string }

/** Dock slot as a <button> (e.g. a sheet trigger). */
export const ActionTile = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<"button"> & TileProps>(function ActionTile(
  { icon, label, hint, className, ...props },
  ref,
) {
  return (
    <button ref={ref} type="button" className={cn(dockClass, className)} {...props}>
      <DockBody icon={icon} label={label} hint={hint} />
    </button>
  )
})

/** Same slot as a link (opens in a new tab: Google reviews). */
export function ActionLinkTile({
  icon,
  label,
  hint,
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<"a">, "children"> & TileProps) {
  return (
    <a target="_blank" rel="noopener noreferrer" className={cn(dockClass, className)} {...props}>
      <DockBody icon={icon} label={label} hint={hint} />
    </a>
  )
}
