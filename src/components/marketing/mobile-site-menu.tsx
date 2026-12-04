"use client"

import Link from "next/link"
import { useState } from "react"
import { MenuIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

export function MobileSiteMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon-lg" className="rounded-full md:hidden" aria-label="Open menu">
          <MenuIcon className="size-5" />
        </Button>
      </SheetTrigger>
      {/* Full-screen on phones: big, easy targets, nothing else competing for attention. */}
      <SheetContent side="right" className="safe-pt safe-pb h-dvh w-full max-w-none gap-0 border-l-0 p-0 sm:max-w-none">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="safe-px flex h-16 items-center border-b">
          <Logo />
        </div>
        <nav aria-label="Mobile" className="safe-px flex-1 overflow-y-auto py-4">
          <ul className="space-y-1">
            {links.map((l, i) => (
              <li key={l.href} className="rise" style={{ "--i": i } as React.CSSProperties}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="pressable flex min-h-14 items-center rounded-xl px-3 text-lg font-semibold hover:bg-muted"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="safe-px space-y-2 border-t py-4">
          <Button asChild className="min-h-12 w-full rounded-xl">
            <Link href="/register" onClick={() => setOpen(false)}>
              Register your restaurant
            </Link>
          </Button>
          <Button asChild variant="outline" className="min-h-12 w-full rounded-xl bg-white">
            <Link href="/login" onClick={() => setOpen(false)}>
              Sign in
            </Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
