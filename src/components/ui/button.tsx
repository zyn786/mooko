import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  // Height, width (icon sizes) and font size come from globals.css (`@layer components`, keyed on
  // data-slot/data-size): 44–48px with 16px text below 1024px, compact on desktop. A caller's
  // own h-*/size-*/text-* class still overrides them.
  "pressable relative hit-target inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40",
        outline:
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        // A busy spinner (svg.animate-spin) doesn't count as an icon: padding stays put when it
        // appears, so the button keeps its size (globals.css "Busy buttons").
        default: "px-4 py-2 has-[>svg:not(.animate-spin)]:px-3",
        xs: "gap-1 px-2 has-[>svg:not(.animate-spin)]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "gap-1.5 px-3 has-[>svg:not(.animate-spin)]:px-2.5",
        lg: "px-6 has-[>svg:not(.animate-spin)]:px-4",
        icon: "",
        "icon-xs": "[&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "",
        "icon-lg": "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
