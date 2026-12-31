"use client"

import { useEffect, useState } from "react"
import { cn } from "cn"
import { MenuCard } from "./menu-card"

/**
 * Phones and tablets: once the menu card (#menu-card) has scrolled off the top, the same link slides
 * in at the bottom, so the menu is always one tap away.
 */
export function MenuBar({ href, detail }: { href: string; detail: string }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const target = document.getElementById("menu-card")
    if (!target) return
    const observer = new IntersectionObserver((entries) => {
      // A busy phone hands over several changes at once: the last one is where the card is now.
      const entry = entries.at(-1)!
      setShow(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0)
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      data-menu-bar
      aria-hidden={!show}
      inert={!show}
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t bg-background pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] transition-transform duration-300 ease-out motion-reduce:transition-none lg:hidden",
        show ? "translate-y-0" : "translate-y-full",
      )}
    >
      <div className="safe-px mx-auto max-w-5xl md:px-8">
        <MenuCard href={href} detail={detail} />
      </div>
    </div>
  )
}
