"use client"

import Link from "next/link"
import { CheckIcon, ChevronDownIcon, SlidersHorizontalIcon } from "lucide-react"
import { cn } from "cn"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export type FilterOption = { href: string; label: string; active: boolean }
/** One group of choices; its first option is the default. */
export type FilterGroup = { label: string; options: FilterOption[] }

/**
 * One "Filters" button for every group (rating, sort). Items are links, so filters stay in the URL.
 * The button shows how many groups differ from their default.
 */
export function FilterMenu({ groups }: { groups: FilterGroup[] }) {
  const changed = groups.filter((g) => g.options[0] && !g.options[0].active)
  const summary = changed.map((g) => `${g.label}: ${(g.options.find((o) => o.active) ?? g.options[0]!).label}`).join(", ")
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
          changed.length ? "bg-brand-black text-white" : "bg-muted hover:bg-muted/70",
        )}
        aria-label={changed.length ? `Filters (${summary})` : "Filters"}
      >
        <SlidersHorizontalIcon className="size-4" aria-hidden />
        Filters
        {changed.length ? (
          <span aria-hidden className="rounded-full bg-brand-lime px-1.5 text-xs font-bold text-brand-black tabular-nums">
            {changed.length}
          </span>
        ) : null}
        <ChevronDownIcon className="size-4 opacity-60" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        {groups.map((g, i) => (
          <DropdownMenuGroup key={g.label}>
            {i > 0 ? <DropdownMenuSeparator /> : null}
            <DropdownMenuLabel className="text-xs text-muted-foreground">{g.label}</DropdownMenuLabel>
            {g.options.map((o) => (
              <DropdownMenuItem key={o.href} asChild className="min-h-11 cursor-pointer">
                <Link href={o.href} aria-current={o.active ? "true" : undefined} scroll={false}>
                  <CheckIcon className={cn("size-4", o.active ? "opacity-100" : "opacity-0")} aria-hidden />
                  {o.label}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
