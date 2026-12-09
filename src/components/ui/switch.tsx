"use client"

import * as React from "react"
import { cn } from "cn"
import { Switch as SwitchPrimitive } from "radix-ui"

/**
 * Sizes: "default" (iOS-size 51×31 below lg, small from lg), "sm", and "compact" (40×24 with a
 * 20px thumb below lg, the same as "default" from lg) for dense lists.
 */
function Switch({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: "sm" | "default" | "compact"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative hit-target inline-flex shrink-0 items-center rounded-full border border-transparent shadow-xs transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-[1.15rem] data-[size=default]:w-8 max-lg:data-[size=default]:h-[1.9375rem] max-lg:data-[size=default]:w-[3.1875rem] max-lg:data-[size=default]:px-px data-[size=compact]:h-[1.15rem] data-[size=compact]:w-8 max-lg:data-[size=compact]:h-6 max-lg:data-[size=compact]:w-10 max-lg:data-[size=compact]:px-px data-[size=sm]:h-3.5 data-[size=sm]:w-6 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input dark:data-[state=unchecked]:bg-input/80",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block rounded-full bg-background ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=compact]/switch:size-4 max-lg:group-data-[size=default]/switch:size-[1.6875rem] max-lg:group-data-[size=default]/switch:shadow-sm max-lg:group-data-[size=compact]/switch:size-5 max-lg:group-data-[size=compact]/switch:shadow-sm data-[state=checked]:translate-x-[calc(100%-2px)] max-lg:group-data-[size=default]/switch:data-[state=checked]:translate-x-[1.25rem] max-lg:group-data-[size=compact]/switch:data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0 motion-reduce:transition-none dark:data-[state=checked]:bg-primary-foreground dark:data-[state=unchecked]:bg-foreground",
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
