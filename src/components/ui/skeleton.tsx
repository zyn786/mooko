import { cn } from "cn"

/**
 * Loading placeholder. Neutral grey, not `bg-accent` (lime in this theme: loading screens were
 * pulsing lime blocks). Pulses only when motion is allowed. Decorative: the region around it
 * carries aria-busy / a "Loading" label.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn("rounded-md bg-black/[0.06] motion-safe:animate-pulse", className)}
      {...props}
    />
  )
}

export { Skeleton }
