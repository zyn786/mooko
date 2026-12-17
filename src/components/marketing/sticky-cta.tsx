"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { cn } from "cn"
import { SUPPORT_WHATSAPP_URL } from "@/config/site"
import { WhatsAppIcon } from "./whatsapp-icon"

/**
 * Phones (≤640px), home page only: a floating pill bar 12px above the bottom with "Start free
 * trial" and a WhatsApp button. Appears once the hero (#hero) has scrolled away; hides while the
 * footer is on screen (the footer also has bottom padding on phones, see `.ed-footer`).
 */
export function StickyCta() {
  const [pastHero, setPastHero] = useState(false)
  const [footerVisible, setFooterVisible] = useState(false)

  useEffect(() => {
    const hero = document.getElementById("hero")
    const footer = document.querySelector("footer")
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === hero) setPastHero(!e.isIntersecting && e.boundingClientRect.top < 0)
        if (e.target === footer) setFooterVisible(e.isIntersecting)
      }
    })
    if (hero) io.observe(hero)
    if (footer) io.observe(footer)
    return () => io.disconnect()
  }, [])

  const shown = pastHero && !footerVisible
  return (
    <div
      aria-hidden={!shown}
      inert={!shown}
      className={cn(
        "fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 flex gap-2 rounded-full bg-white p-1.5 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_36px_-12px_rgb(17_17_17/0.3)] transition-[translate,opacity] duration-500 ease-[cubic-bezier(.22,1,.36,1)] sm:hidden motion-reduce:transition-none",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[calc(100%+24px)] opacity-0",
      )}
    >
      <Link
        href="/register"
        className="flex h-12 flex-1 items-center justify-center rounded-full bg-brand-lime text-base font-semibold text-brand-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        Start 30-day free trial
      </Link>
      <a
        href={SUPPORT_WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="grid size-12 shrink-0 place-items-center rounded-full bg-[#1DA851] text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <WhatsAppIcon className="size-6" />
      </a>
    </div>
  )
}
