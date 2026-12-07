"use client"

import Link from "next/link"
import { BellIcon, LogOutIcon, ShieldCheckIcon, StarIcon, UserIcon } from "lucide-react"
import { cn } from "cn"
import { SignOutButton } from "@/components/pwa/sign-out-button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type BellItem = { id: string; rating: number; message: string | null; createdAt: string }

const trigger =
  "pressable relative grid size-11 place-items-center rounded-xl text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"

/** Bell with the unread-feedback count; opens the five newest unread entries. */
export function FeedbackBell({ unread, items, timeZone }: { unread: number; items: BellItem[]; timeZone: string }) {
  const label = unread ? `${unread} new feedback` : "No new feedback"
  const date = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", timeZone })
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={trigger} aria-label={label}>
        <BellIcon className="size-5" aria-hidden />
        {unread ? (
          <span
            aria-hidden
            className="absolute top-0 -right-0.5 h-5 min-w-5 ring-2 ring-background rounded-full bg-brand-black px-1.5 text-center text-[0.6875rem] leading-5 font-bold text-white tabular-nums"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-1.5">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>New feedback</span>
          <span className="text-xs font-normal text-muted-foreground tabular-nums">{unread}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.length ? (
          items.map((f) => (
            <DropdownMenuItem key={f.id} asChild className="block rounded-lg px-2 py-2">
              <Link href="/dashboard/feedback?status=new">
                <span className="flex items-center justify-between gap-2">
                  <span className="inline-flex gap-0.5" aria-label={`${f.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <StarIcon
                        key={n}
                        aria-hidden
                        className={cn("size-3.5", n <= f.rating ? "fill-amber-400 stroke-amber-500" : "fill-muted stroke-black/15")}
                      />
                    ))}
                  </span>
                  <span className="text-xs text-muted-foreground">{date.format(new Date(f.createdAt))}</span>
                </span>
                <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">
                  {f.message || "No comment, rating only."}
                </span>
              </Link>
            </DropdownMenuItem>
          ))
        ) : (
          <p className="px-2 py-3 text-sm text-muted-foreground">You&apos;re all caught up.</p>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="min-h-11 rounded-lg px-2 font-semibold">
          <Link href={unread ? "/dashboard/feedback?status=new" : "/dashboard/feedback"}>Open inbox</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function initials(name: string | null, email: string | null) {
  const source = name?.trim() || email?.split("@")[0] || "?"
  const parts = source.split(/[\s._-]+/).filter(Boolean)
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "")).toUpperCase()
}

/** Avatar menu: who is signed in, account pages, sign out. */
export function AccountMenu({ name, email }: { name: string | null; email: string | null }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="pressable grid size-11 place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        aria-label="Account menu"
      >
        <span className="grid size-9 place-items-center rounded-full bg-brand-lime text-sm font-bold text-brand-black">
          {initials(name, email)}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <DropdownMenuLabel className="font-normal">
          {name ? <span className="block truncate font-semibold">{name}</span> : null}
          <span className="block truncate text-xs text-muted-foreground">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="min-h-11 rounded-lg">
          <Link href="/dashboard/settings/account">
            <UserIcon aria-hidden /> Your account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-11 rounded-lg">
          <Link href="/dashboard/settings/security">
            <ShieldCheckIcon aria-hidden /> Security
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {/* A form, not a menu item: the sign-out action must submit even as the menu closes. */}
        <SignOutButton className="h-11 w-full justify-start px-2">
          <LogOutIcon aria-hidden /> Sign out
        </SignOutButton>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
