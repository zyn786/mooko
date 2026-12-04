"use client"

import Link from "next/link"
import { LogOutIcon, SettingsIcon, ShieldCheckIcon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { clearRuntimeCaches } from "@/components/pwa/service-worker"
import { signOut } from "@/features/auth/actions"

/** Top-bar account menu (tablet and desktop): who's signed in, settings, Super Admin, sign out. */
export function AccountMenu({ email, isAdmin, canSettings }: { email: string; isAdmin: boolean; canSettings: boolean }) {
  const initial = email.trim().charAt(0).toUpperCase() || "?"
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="pressable grid size-11 shrink-0 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="grid size-9 place-items-center rounded-full bg-brand-black font-heading text-sm font-bold text-white">
          {initial}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <span className="block text-xs text-muted-foreground">Signed in as</span>
          <span className="block truncate text-sm font-medium" title={email}>
            {email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {canSettings ? (
          <DropdownMenuItem asChild className="min-h-11">
            <Link href="/dashboard/settings">
              <SettingsIcon aria-hidden />
              Settings
            </Link>
          </DropdownMenuItem>
        ) : null}
        {isAdmin ? (
          <DropdownMenuItem asChild className="min-h-11">
            <Link href="/super-admin">
              <ShieldCheckIcon aria-hidden />
              Super Admin
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <form action={signOut} onSubmit={clearRuntimeCaches}>
          <DropdownMenuItem asChild className="min-h-11 w-full">
            <button type="submit">
              <LogOutIcon aria-hidden />
              Sign out
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
