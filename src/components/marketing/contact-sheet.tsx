"use client"

import { useEffect, useState } from "react"
import { ArrowUpRightIcon, MailIcon } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP_DISPLAY, SUPPORT_WHATSAPP_URL } from "@/config/site"
import { ContactForm } from "@/features/marketing/contact-form"
import { WhatsAppIcon } from "./whatsapp-icon"

const HASH = "#contact"

const QUICK =
  "group flex min-h-[112px] flex-col justify-between gap-3 rounded-[20px] p-4 transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

/**
 * Contact panel: full screen on phones, a right-side sheet from 640px. Opens whenever the URL
 * hash becomes #contact, so every "Contact" link (header, footer, Chain plan, old /contact
 * redirect) is a plain link that also works without JS (it lands at the top of the page).
 * Radix Dialog gives Esc to close, a focus trap and focus return.
 */
export function ContactSheet() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const sync = () => {
      if (location.hash === HASH) setOpen(true)
    }
    sync()
    addEventListener("hashchange", sync)
    return () => removeEventListener("hashchange", sync)
  }, [])

  function onOpenChange(next: boolean) {
    setOpen(next)
    // Clear the hash so the same link opens the panel again next time.
    if (!next && location.hash === HASH) history.replaceState(null, "", location.pathname + location.search)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto border-0 bg-background p-0 sm:max-w-[30rem]">
        {/* safe-pt sets padding-top itself, so the visual top space lives on an inner wrapper. */}
        <div className="safe-pt">
          <div className="px-6 pt-16 pr-16 sm:px-8 sm:pt-20">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[13px] font-semibold shadow-[inset_0_0_0_1px_rgb(17_17_17/0.1)]">
              <span className="ed-pulse text-[#3FA34D]" aria-hidden /> We usually reply the same day
            </span>
            <SheetTitle className="mt-5 font-heading text-[40px] leading-[1] font-extrabold tracking-[-0.045em]">Talk to us.</SheetTitle>
            <SheetDescription className="mt-3 text-[16px] text-muted-foreground">
              Questions about Mooko, pricing or setup? Pick the quickest way.
            </SheetDescription>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 px-6 pt-7 sm:px-8">
          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`${QUICK} bg-brand-black text-white hover:bg-brand-black/90`}
          >
            <span className="flex items-start justify-between">
              <span className="grid size-10 place-items-center rounded-xl bg-[#1DA851] text-white">
                <WhatsAppIcon className="size-5" />
              </span>
              <ArrowUpRightIcon
                className="size-4 text-white/50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden
              />
            </span>
            <span>
              <span className="block text-[15px] font-semibold">WhatsApp</span>
              <span className="block truncate text-[13px] text-white/65 tabular-nums">{SUPPORT_WHATSAPP_DISPLAY}</span>
            </span>
            <span className="sr-only">(opens WhatsApp)</span>
          </a>
          <a href={`mailto:${SUPPORT_EMAIL}`} className={`${QUICK} bg-white shadow-[inset_0_0_0_1px_rgb(17_17_17/0.08)] hover:bg-white/70`}>
            <span className="flex items-start justify-between">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-black text-brand-lime">
                <MailIcon className="size-5" aria-hidden />
              </span>
              <ArrowUpRightIcon
                className="size-4 text-black/35 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden
              />
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold">Email</span>
              <span className="block truncate text-[13px] text-muted-foreground">{SUPPORT_EMAIL}</span>
            </span>
          </a>
        </div>

        <div className="flex items-center gap-3 px-6 pt-8 sm:px-8">
          <span className="h-px flex-1 bg-black/10" />
          <span className="text-[13px] font-semibold text-muted-foreground">or send a message</span>
          <span className="h-px flex-1 bg-black/10" />
        </div>

        <div className="safe-pb px-6 pt-6 pb-8 sm:px-8">
          <div className="rounded-[24px] bg-white p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_12px_32px_-16px_rgb(17_17_17/0.12)] sm:p-6">
            <ContactForm />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
