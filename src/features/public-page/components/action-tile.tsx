import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import { cn } from "cn"

/**
 * One slot of the Quick actions dock on the guest page: a 48px black tile with a lime glyph and a
 * short label under it. Each slot is flex-1 capped at 25%, so 1–4 slots stay centred on one line
 * at the same size. The longer hint (network name, address) is screen-reader only.
 */
const dockClass =
  "group pressable relative flex min-w-0 flex-1 basis-0 max-w-[25%] flex-col items-center gap-1.5 rounded-xl py-0.5 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

function DockBody({ icon, label, hint }: { icon: ReactNode; label: string; hint?: string }) {
  return (
    <>
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-black bg-linear-to-b from-[#262626] to-brand-black text-brand-lime shadow-xs ring-1 ring-black/5 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:bg-brand-lime group-hover:text-brand-black motion-reduce:transition-none [&_svg]:size-5">
        {icon}
      </span>
      <span className="w-full truncate text-xs leading-tight font-semibold tracking-tight text-foreground">{label}</span>
      {hint ? <span className="sr-only">: {hint}</span> : null}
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
