"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRightIcon, UtensilsIcon } from "lucide-react"
import { cn } from "cn"

/**
 * Phones and tablets: once the "Explore the menu" card (#menu-hero) has scrolled off the top, the
 * same link slides in at the bottom, so the menu is always one tap away.
 */
export function MenuBar({ href, detail }: { href: string; detail: string }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const target = document.getElementById("menu-hero")
    if (!target) return
    const observer = new IntersectionObserver(([entry]) =>
      setShow(!entry!.isIntersecting && entry!.boundingClientRect.bottom <= 0),
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      data-menu-bar
      aria-hidden={!show}
      inert={!show}
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t bg-background pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-[transform,opacity] duration-300 ease-(--ease-ios) motion-reduce:transition-opacity lg:hidden",
        show ? "translate-y-0 opacity-100" : "translate-y-full opacity-0",
      )}
    >
      <div className="safe-px mx-auto max-w-xl md:max-w-3xl">
        <Link
          href={href}
          className="pressable flex min-h-14 items-center gap-3 rounded-2xl bg-brand-lime px-3 py-2 text-brand-black ring-1 ring-black/10 ring-inset hover:bg-brand-lime-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-black text-brand-lime">
            <UtensilsIcon className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-heading text-base leading-tight font-bold">Explore the menu</span>
            <span className="block truncate text-[0.8125rem] leading-tight font-medium text-brand-black/65">{detail}</span>
          </span>
          <ArrowRightIcon className="size-5 shrink-0" aria-hidden />
        </Link>
      </div>
    </div>
  )
}
