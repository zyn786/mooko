"use client"

import { useState } from "react"
import { CheckIcon, CopyIcon, GlobeIcon, MailIcon, MapPinIcon, NavigationIcon, PhoneIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import type { OpeningHours } from "../hours-core"
import { ActionTile } from "./action-tile"
import { TodayHours } from "./open-status"

type Contact = { kind: "phone" | "email" | "website"; href: string; label: string; value: string }

const CONTACT_ICON = {
  phone: <PhoneIcon className="size-4" aria-hidden />,
  email: <MailIcon className="size-4" aria-hidden />,
  website: <GlobeIcon className="size-4" aria-hidden />,
}

/** Directions tile + bottom sheet: address (copy), Open in Maps, phone / email / website. */
export function DirectionsSheet({
  address,
  hint,
  mapsUrl,
  contacts,
  hours,
  timeZone,
}: {
  address: string | null
  hint: string
  mapsUrl: string | null
  contacts: Contact[]
  hours: OpeningHours | null
  timeZone: string
}) {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState(false)

  async function copyAddress() {
    if (!address) return
    try {
      await navigator.clipboard.writeText(address)
      setCopyError(false)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopyError(true)
    }
  }

  return (
    <Sheet onOpenChange={(open) => !open && setCopyError(false)}>
      <SheetTrigger asChild>
        <ActionTile icon={<MapPinIcon aria-hidden />} label="Directions & contact" hint={hint} />
      </SheetTrigger>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="safe-pb mx-auto max-h-[92dvh] max-w-lg gap-0 overflow-y-auto rounded-t-3xl border-0"
      >
        <div aria-hidden className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-black/10" />
        <SheetHeader className="flex-row items-center gap-3 px-6 pt-4 pb-3 text-left">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-black text-brand-lime">
            <MapPinIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <SheetTitle className="text-lg font-bold">Directions &amp; contact</SheetTitle>
            <SheetDescription className="truncate">
              {hours ? <TodayHours hours={hours} timeZone={timeZone} /> : "How to find and reach us"}
            </SheetDescription>
          </div>
        </SheetHeader>

        <div className="space-y-4 border-t px-6 pt-4 pb-6">
          {address || mapsUrl ? (
            <div className="space-y-3 rounded-2xl border bg-muted/50 p-4">
              {address ? (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[0.8125rem] font-semibold text-muted-foreground">Address</p>
                    <p className="mt-1 font-heading text-[1.0625rem] leading-snug font-semibold break-words sm:text-base">{address}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyAddress()}
                    className={cn(
                      "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors",
                      copied ? "border-brand-black bg-brand-black text-brand-lime" : "bg-white hover:bg-muted",
                    )}
                  >
                    {copied ? <CheckIcon className="size-3.5" aria-hidden /> : <CopyIcon className="size-3.5" aria-hidden />}
                    {copied ? "Copied" : "Copy"}
                    <span className="sr-only"> address</span>
                  </button>
                </div>
              ) : null}
              {copyError ? (
                <p role="alert" className="text-sm text-destructive">
                  Couldn&apos;t copy. Press and hold the address to copy it.
                </p>
              ) : null}
              <p className="sr-only" aria-live="polite">
                {copied ? "Address copied" : ""}
              </p>
              {mapsUrl ? (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="directions_click"
                  className="pressable flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-lime font-semibold text-brand-black ring-1 ring-black/10 ring-inset hover:bg-brand-lime-strong"
                >
                  <NavigationIcon className="size-4" aria-hidden /> Open in Maps
                </a>
              ) : null}
            </div>
          ) : null}

          {contacts.length ? (
            <div>
              <p className="mb-2 text-[0.8125rem] font-semibold text-muted-foreground">Contact</p>
              <ul className={cn("grid gap-2", contacts.length > 1 && "grid-cols-2")}>
                {contacts.map((c, i) => (
                  // An odd last card spans the row.
                  <li key={c.kind} className={cn(contacts.length % 2 === 1 && i === contacts.length - 1 && "col-span-2")}>
                    <a
                      href={c.href}
                      data-track="contact_click"
                      {...(c.href.startsWith("https://") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="pressable flex min-h-14 items-center gap-2.5 rounded-2xl border bg-muted/50 p-2.5 hover:bg-muted"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-black text-brand-lime">
                        {CONTACT_ICON[c.kind]}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-base font-semibold sm:text-sm">{c.label}</span>
                        <span className="block truncate text-xs text-muted-foreground">{c.value}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <SheetClose asChild>
            <Button type="button" variant="ghost" className="h-11 w-full text-muted-foreground">
              Done
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  )
}
