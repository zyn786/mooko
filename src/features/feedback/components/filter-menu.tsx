"use client"

import Link from "next/link"
import { CheckIcon, ChevronDownIcon } from "lucide-react"
import { cn } from "cn"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

export type FilterOption = { href: string; label: string; active: boolean }

/** Compact "Label: Value ▾" button whose menu items are links (filters stay in the URL). */
export function FilterMenu({ label, options }: { label: string; options: FilterOption[] }) {
  const current = options.find((o) => o.active) ?? options[0]!
  const filtered = options[0] ? !options[0].active : false
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 sm:min-h-11 sm:flex-none sm:justify-start text-sm whitespace-nowrap max-sm:min-h-11 max-sm:text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
          filtered ? "bg-brand-black text-white" : "bg-muted hover:bg-muted/70",
        )}
        aria-label={`${label}: ${current.label}`}
      >
        <span className={filtered ? "text-white/70" : "text-muted-foreground"}>{label}:</span>
        <span className="font-semibold">{current.label}</span>
        <ChevronDownIcon className="size-4 opacity-60" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-44">
        {options.map((o) => (
          <DropdownMenuItem key={o.href} asChild className="min-h-11 cursor-pointer">
            <Link href={o.href} aria-current={o.active ? "true" : undefined}>
              <CheckIcon className={cn("size-4", o.active ? "opacity-100" : "opacity-0")} aria-hidden />
              {o.label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
