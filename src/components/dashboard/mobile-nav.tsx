"use client"

import { useState, type ReactNode } from "react"
import { MenuIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { NavLinks, type NavBadges } from "./nav-links"
import type { NavGroup } from "./nav-config"
import { TAB_HREFS } from "./tab-bar"

/**
 * Navigation sheet. `variant="sheet"` (the tab bar's "More"): rises from the bottom, where the
 * tap was, and lists only what the tab bar doesn't show, as large grouped rows, then the account
 * card. `"drawer"` (no restaurant yet, no tab bar): the full list from the left.
 */
export function MobileNav({
  groups,
  badges,
  header,
  footer,
  trigger,
  variant = "drawer",
}: {
  groups: NavGroup[]
  badges?: NavBadges
  header?: ReactNode
  footer?: ReactNode
  /** Custom trigger (e.g. the tab bar's "More"); defaults to a menu icon button. */
  trigger?: ReactNode
  variant?: "drawer" | "sheet"
}) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {trigger ?? (
          <Button variant="ghost" size="icon-lg" aria-label="Open menu">
            <MenuIcon className="size-5" />
          </Button>
        )}
      </SheetTrigger>
      {variant === "sheet" ? (
        <SheetContent
          side="bottom"
          className="safe-pb mx-auto max-h-[85dvh] max-w-lg gap-0 overflow-y-auto rounded-t-3xl border-0 bg-background p-0"
        >
          <div aria-hidden className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-black/10" />
          <SheetHeader className="px-5 pt-3 pb-2 text-left">
            <SheetTitle className="font-heading text-xl font-bold">More</SheetTitle>
          </SheetHeader>
          {/* Taps inside navigate; close the sheet on any link click (switcher keeps its own). */}
          <div className="space-y-4 px-5 pb-6" onClick={(e) => (e.target as Element).closest("a[href]") && close()}>
            {header}
            <NavLinks groups={groups} badges={badges} exclude={TAB_HREFS} variant="list" onNavigate={close} />
            {footer ? <div className="rounded-2xl border bg-white p-1">{footer}</div> : null}
          </div>
        </SheetContent>
      ) : (
        <SheetContent side="left" showCloseButton={false} className="w-[min(20rem,85vw)] gap-0 overflow-y-auto p-0">
          <SheetHeader className="border-b">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            {header}
          </SheetHeader>
          <div className="flex-1 p-3">
            <NavLinks groups={groups} badges={badges} onNavigate={close} />
          </div>
          {footer ? <div className="border-t p-3">{footer}</div> : null}
        </SheetContent>
      )}
    </Sheet>
  )
}