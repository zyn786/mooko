"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, type CSSProperties } from "react"
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { SUPPORT_WHATSAPP_DISPLAY, SUPPORT_WHATSAPP_URL, TAGLINE } from "@/config/site"
import { WhatsAppIcon } from "./whatsapp-icon"

/**
 * ≤760px menu: a full-screen black sheet. Big numbered links rise in one after another, the
 * current page is marked with a lime dot, then Get started / Sign in and a WhatsApp row.
 * Motion: the shared `.rise` stagger (off under reduced motion).
 */
export function MobileSiteMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const close = () => setOpen(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Open menu"
          className="grid size-11 place-items-center rounded-full bg-white shadow-[inset_0_0_0_1px_rgb(17_17_17/0.1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring min-[1180px]:hidden"
        >
          <span aria-hidden className="flex w-[18px] flex-col gap-1.5">
            <span className="h-[2px] rounded bg-brand-black" />
            <span className="h-[2px] w-3 rounded bg-brand-black" />
          </span>
        </button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto border-0 bg-brand-black p-0 text-white sm:max-w-full [&>button:last-child>span]:bg-white/10 [&>button:last-child>span]:text-white [&>button:last-child>span]:shadow-none"
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="safe-pt flex h-[68px] items-center px-5">
          <Logo onDark className="text-[26px]" />
        </div>

        <nav aria-label="Mobile" className="flex-1 px-5 pt-6">
          <ul>
            {links.map((l, i) => {
              const current = !l.href.includes("#") && pathname === l.href
              return (
                <li key={l.href} className="rise border-b border-white/10" style={{ "--i": i } as CSSProperties}>
                  <a
                    href={l.href}
                    onClick={close}
                    aria-current={current ? "page" : undefined}
                    className="group flex min-h-[68px] items-center gap-4 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime"
                  >
                    <span className="w-7 text-[13px] font-semibold text-white/55 tabular-nums">0{i + 1}</span>
                    <span className="flex-1 font-heading text-[34px] leading-none font-extrabold tracking-[-0.04em]">
                      {l.label}
                    </span>
                    {current ? <span aria-hidden className="size-2.5 rounded-full bg-brand-lime" /> : null}
                    <ArrowUpRightIcon
                      aria-hidden
                      className="size-5 text-white/35 transition-[color,translate] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-lime"
                    />
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="safe-pb space-y-3 px-5 pt-8 pb-6">
          <div className="rise grid grid-cols-2 gap-2" style={{ "--i": links.length } as CSSProperties}>
            <Link
              href="/register"
              onClick={close}
              className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-brand-lime text-[15px] font-semibold text-brand-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Get started <ArrowRightIcon className="size-4" aria-hidden />
            </Link>
            <Link
              href="/login"
              onClick={close}
              className="flex h-12 items-center justify-center rounded-full text-[15px] font-semibold text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Sign in
            </Link>
          </div>
          <a
            href={SUPPORT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rise flex min-h-14 items-center gap-3 rounded-2xl bg-white/[0.06] p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime"
            style={{ "--i": links.length + 1 } as CSSProperties}
          >
            <span className="grid size-10 place-items-center rounded-xl bg-[#1DA851] text-white">
              <WhatsAppIcon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold">Questions? WhatsApp us</span>
              <span className="block text-[13px] text-white/55 tabular-nums">{SUPPORT_WHATSAPP_DISPLAY}</span>
            </span>
            <span className="sr-only">(opens WhatsApp)</span>
          </a>
          <p className="pt-2 text-center text-[12px] text-white/55">{TAGLINE}</p>
        </div>
      </SheetContent>
    </Sheet>
  )
}
