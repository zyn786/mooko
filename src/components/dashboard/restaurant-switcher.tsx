"use client"

import { CheckIcon, ChevronsUpDownIcon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { switchRestaurant } from "@/features/restaurants/actions"
import { cldUrl } from "@/lib/cloudinary-url"

type Option = { id: string; name: string; role: string; logoUrl: string | null }

/** Restaurant logo; the lime initial tile when none is uploaded. Fixed size, so no shift when it loads. */
function RestaurantMark({ name, logoUrl, className }: { name: string; logoUrl: string | null; className?: string }) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized logo
      <img
        src={cldUrl(logoUrl, { width: 72, height: 72 })}
        alt=""
        width={36}
        height={36}
        className={className ?? "size-9 shrink-0 rounded-lg bg-muted object-cover ring-1 ring-black/5"}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={
        className ??
        "grid size-9 shrink-0 place-items-center rounded-lg bg-brand-lime font-heading text-sm font-bold text-brand-black"
      }
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  )
}

export function RestaurantSwitcher({ options, activeId }: { options: Option[]; activeId: string }) {
  const active = options.find((o) => o.id === activeId) ?? options[0]
  if (!active) return null

  const label = (
    <span className="flex min-w-0 items-center gap-3">
      <RestaurantMark name={active.name} logoUrl={active.logoUrl} />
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
      <DropdownMenuTrigger className="flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border bg-white px-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {label}
        <ChevronsUpDownIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Switch restaurant</DropdownMenuLabel>
        {options.map((o) => (
          <form key={o.id} action={switchRestaurant}>
            <input type="hidden" name="restaurantId" value={o.id} />
            <DropdownMenuItem asChild>
              <button type="submit" className="flex w-full items-center gap-2">
                {o.logoUrl ? (
                  <RestaurantMark
                    name={o.name}
                    logoUrl={o.logoUrl}
                    className="size-6 shrink-0 rounded-md bg-muted object-cover ring-1 ring-black/5"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="grid size-6 shrink-0 place-items-center rounded-md bg-brand-lime font-heading text-xs font-bold text-brand-black"
                  >
                    {o.name.trim().charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate">{o.name}</span>
                {o.id === active.id ? <CheckIcon className="size-4" aria-hidden /> : null}
              </button>
            </DropdownMenuItem>
          </form>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
