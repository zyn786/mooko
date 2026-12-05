"use client"

import { useTransition } from "react"
import { CheckIcon, ChevronsUpDownIcon, Loader2Icon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { switchRestaurant } from "@/features/restaurants/actions"

type Option = { id: string; name: string; role: string }

function Initial({ name }: { name: string }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-lime font-heading text-sm font-bold text-brand-black">
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}

export function RestaurantSwitcher({ options, activeId }: { options: Option[]; activeId: string }) {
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
      <Initial name={active.name} />
      <span className="min-w-0 text-left">
        <span className="block truncate text-sm font-semibold">{active.name}</span>
        <span className="block text-xs text-muted-foreground capitalize">{active.role}</span>
      </span>
    </span>
  )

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
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Switch restaurant</DropdownMenuLabel>
        {options.map((o) => (
          <DropdownMenuItem key={o.id} onSelect={() => choose(o.id)} className="flex w-full items-center gap-2">
            <span className="min-w-0 flex-1 truncate">{o.name}</span>
            {o.id === active.id ? <CheckIcon className="size-4" aria-hidden /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
