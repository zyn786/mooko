"use client"

import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { cn } from "cn"

/**
 * Header links for the one-page site. On the home page it highlights the section in view
 * (scroll-spy); elsewhere the links simply go to "/#section".
 *
 * Every `main section[id]` is watched, not only the linked ones: while a section without a
 * header link (founder note, feedback, analytics…) is in view nothing is highlighted, instead
 * of the last linked section staying lit.
 */
/** Home sections without their own link that belong to a linked one (all product features). */
const ALIAS: Record<string, string> = { feedback: "features", dashboard: "features" }

export function SectionNav({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname()
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    if (pathname !== "/") return
    const linked = new Set(links.map((l) => l.href.split("#")[1]).filter(Boolean))
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main section[id]"))
    const inBand = new Set<HTMLElement>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inBand.add(e.target as HTMLElement)
          else inBand.delete(e.target as HTMLElement)
        }
        // Topmost section crossing the band wins.
        const current = [...inBand].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0]
        const id = current ? (ALIAS[current.id] ?? current.id) : null
        setActive(id && linked.has(id) ? id : null)
      },
      // A section counts as "current" while it crosses the upper-middle of the screen.
      { rootMargin: "-30% 0px -60% 0px" },
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [pathname, links])

  return (
    <nav aria-label="Main" className="ed-navgroup hidden items-center gap-0.5 min-[1180px]:flex">
      {links.map((l) => {
        const id = l.href.split("#")[1]
        // Page links (e.g. /pricing) are active on their page; section links via scroll-spy.
        const page = !l.href.includes("#") && pathname === l.href
        const current = page || (pathname === "/" && !!id && active === id)
        return (
          <a
            key={l.href}
            href={l.href}
            aria-current={page ? "page" : current ? "location" : undefined}
            className={cn(
              "ed-navlink inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              current ? "bg-brand-black text-white" : "text-foreground/70 hover:bg-black/5 hover:text-foreground",
            )}
          >
            {/* Lime dot marks the section in view, like the section label pills. */}
            {current ? <span aria-hidden className="size-1.5 rounded-full bg-brand-lime" /> : null}
            {l.label}
          </a>
        )
      })}
    </nav>
  )
}
