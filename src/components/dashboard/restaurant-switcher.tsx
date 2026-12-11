"use client"

import { useTransition } from "react"
import { CheckIcon, ChevronDownIcon, ChevronsUpDownIcon, Loader2Icon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { switchRestaurant } from "@/features/restaurants/actions"
import { cldUrl } from "@/lib/cloudinary-url"
import { cn } from "cn"

type Option = { id: string; name: string; role: string; logoUrl: string | null }

/** The restaurant's logo (Profile → Logo); its first letter on lime until one is uploaded. */
function Avatar({ name, logoUrl, className = "size-9" }: { name: string; logoUrl: string | null; className?: string }) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes it.
      <img
        src={cldUrl(logoUrl, { width: 72, height: 72 })}
        alt=""
        width={36}
        height={36}
        className={cn("shrink-0 rounded-lg border bg-white object-cover", className)}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-lg bg-brand-lime font-heading text-sm font-bold text-brand-black",
        className,
      )}
    >
      {name.trim().charAt(0).toUpperCase() || "M"}
    </span>
  )
}

export function RestaurantSwitcher({
  options,
  activeId,
  variant = "card",
}: {
  options: Option[]
  activeId: string
  /** "bar": the phone header's title button (name + chevron; plain text with one restaurant). */
  variant?: "card" | "bar"
}) {
  const [switching, startSwitch] = useTransition()
  const active = options.find((o) => o.id === activeId) ?? options[0]
  if (!active) return null

  function choose(id: string) {
    if (id === active?.id) return
    const fd = new FormData()
    fd.set("restaurantId", id)
    startSwitch(() => switchRestaurant(fd))
  }

  const label = (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar name={active.name} logoUrl={active.logoUrl} />
      <span className="min-w-0 text-left">
        <span className="block truncate text-sm font-semibold">{active.name}</span>
        <span className="block text-xs text-muted-foreground capitalize">{active.role}</span>
      </span>
    </span>
  )

  const items = (
    <DropdownMenuContent align="start" className="w-64">
      <DropdownMenuLabel>Switch restaurant</DropdownMenuLabel>
      {options.map((o) => (
        <DropdownMenuItem key={o.id} onSelect={() => choose(o.id)} className="flex min-h-11 w-full items-center gap-2 lg:min-h-0">
          <Avatar name={o.name} logoUrl={o.logoUrl} className="size-7 rounded-md text-xs" />
          <span className="min-w-0 flex-1 truncate">{o.name}</span>
          {o.id === active.id ? <CheckIcon className="size-4" aria-hidden /> : null}
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  )

  if (variant === "bar") {
    const title = "min-w-0 truncate font-heading text-[1.0625rem] font-bold"
    if (options.length < 2) return <span className={title}>{active.name}</span>
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-busy={switching}
          disabled={switching}
          aria-label={`${active.name}: switch restaurant`}
          className="pressable flex min-h-11 max-w-full min-w-0 items-center gap-1 rounded-xl px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className={title}>{active.name}</span>
          {switching ? (
            <Loader2Icon className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden />
          ) : (
            <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          )}
        </DropdownMenuTrigger>
        {items}
      </DropdownMenu>
    )
  }

  if (options.length < 2) {
    return <div className="flex min-h-12 items-center rounded-xl border bg-white px-2">{label}</div>
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-busy={switching}
        disabled={switching}
        className="flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border bg-white px-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {label}
        {switching ? (
          <Loader2Icon className="size-4 shrink-0 animate-spin text-muted-foreground" aria-label="Switching restaurant" />
        ) : (
          <ChevronsUpDownIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        )}
      </DropdownMenuTrigger>
      {items}
    </DropdownMenu>
  )
}
