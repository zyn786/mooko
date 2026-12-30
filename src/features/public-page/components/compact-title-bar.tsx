"use client"

import { useEffect, useState } from "react"
import { cn } from "cn"

/**
 * iOS "large title → inline title": once the page header scrolls away, a frosted bar
 * slides down with the restaurant's name. Watches #profile-header. The menu link is in MenuBar.
 */
export function CompactTitleBar({ name }: { name: string }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const target = document.getElementById("profile-header")
    if (!target) return
    const observer = new IntersectionObserver(([entry]) => setShow(!entry!.isIntersecting), {
      rootMargin: "-44px 0px 0px 0px",
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      data-compact-bar
      aria-hidden={!show}
      inert={!show}
      className={cn(
        "safe-pt fixed inset-x-0 top-0 z-40 border-b border-border bg-background transition-[transform,opacity] duration-300 ease-(--ease-ios) motion-reduce:transition-opacity",
        show ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0",
      )}
    >
      {/* 44px tall at most so it never crowds the page. */}
      <div className="safe-px mx-auto flex h-11 max-w-xl items-center md:max-w-3xl">
        <p className="min-w-0 truncate font-heading text-[1.0625rem] font-bold tracking-[-0.01em]">{name}</p>
      </div>
    </div>
  )
}
