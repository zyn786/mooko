"use client"

import { useState, type ReactNode } from "react"
import { MenuIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { NavLinks, type NavBadges } from "./nav-links"
import type { NavGroup } from "./nav-config"

export function MobileNav({
  groups,
  badges,
  header,
  footer,
  trigger,
}: {
  groups: NavGroup[]
  badges?: NavBadges
  header?: ReactNode
  footer?: ReactNode
  /** Custom trigger (e.g. the tab bar's "More"); defaults to a menu icon button. */
  trigger?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {trigger ?? (
          <Button variant="ghost" size="icon-lg" aria-label="Open menu">
            <MenuIcon className="size-5" />
          </Button>
        )}
      </SheetTrigger>
      <SheetContent side="left" showCloseButton={false} className="w-[min(20rem,85vw)] gap-0 overflow-y-auto p-0">
        <SheetHeader className="border-b">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          {header}
        </SheetHeader>
        <div className="flex-1 p-3">
          <NavLinks groups={groups} badges={badges} onNavigate={() => setOpen(false)} />
        </div>
        {footer ? <div className="border-t p-3">{footer}</div> : null}
      </SheetContent>
    </Sheet>
  )
}
