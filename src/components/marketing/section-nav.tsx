"use client"

import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { cn } from "cn"

/**
 * Header links for the one-page site. On the home page it highlights the section in view
 * (scroll-spy); elsewhere the links simply go to "/#section".
 */
export function SectionNav({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname()
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    if (pathname !== "/") return
    const ids = links.map((l) => l.href.split("#")[1]!).filter(Boolean)
    const sections = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el))
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      // A section counts as "current" while it crosses the upper-middle of the screen.
      { rootMargin: "-30% 0px -60% 0px" },
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [pathname, links])

  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {links.map((l) => {
        const id = l.href.split("#")[1]
        const current = pathname === "/" && active === id
        return (
          <a
            key={l.href}
            href={l.href}
            aria-current={current ? "location" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium transition-colors",
              current ? "bg-brand-black text-white" : "text-foreground/75 hover:bg-black/5 hover:text-foreground",
            )}
          >
            {l.label}
          </a>
        )
      })}
    </nav>
  )
}
