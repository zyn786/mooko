"use client"

import { useEffect, useState, type CSSProperties, type ReactNode } from "react"
import {
  AtSignIcon,
  ChevronDownIcon,
  ClockIcon,
  LayoutListIcon,
  MapPinIcon,
  StoreIcon,
  WifiIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { PROFILE_SECTIONS, type ProfileSectionKey } from "../schemas"

const META: Record<ProfileSectionKey, { label: string; hint: string; icon: LucideIcon }> = {
  details: { label: "Details", hint: "Name, photos, contact and publishing", icon: StoreIcon },
  socials: { label: "Socials", hint: "WhatsApp, Instagram, Facebook, YouTube", icon: AtSignIcon },
  hours: { label: "Hours", hint: "When you're open, and your time zone", icon: ClockIcon },
  wifi: { label: "Wi-Fi", hint: "Guest network and password", icon: WifiIcon },
  locations: { label: "Locations", hint: "Your branches, addresses and phone numbers", icon: MapPinIcon },
  sections: { label: "Page sections", hint: "What guests see on your page", icon: LayoutListIcon },
}

/** Keeps ?tab= in the address bar without a server round trip (reload/share keeps the section). */
function writeTab(key: ProfileSectionKey | null) {
  const url = new URL(window.location.href)
  if (key) url.searchParams.set("tab", key)
  else url.searchParams.delete("tab")
  url.hash = ""
  window.history.replaceState(window.history.state, "", url)
}

/**
 * The profile's five sections, each rendered once and kept mounted (unsaved input survives switching).
 * Wide screens: tabs. Phones/tablets: collapsible rows, one open at a time. Both switch instantly on
 * the client; nothing reloads.
 */
export function ProfileSections({
  initial,
  opened,
  status,
  panels,
}: {
  /** Section from ?tab= (the wide-screen tab; details when absent). */
  initial: ProfileSectionKey
  /** Whether ?tab= was given: phones start with that row open, otherwise all closed. */
  opened: boolean
  status: Record<ProfileSectionKey, string>
  panels: Record<ProfileSectionKey, ReactNode>
}) {
  const [tab, setTab] = useState<ProfileSectionKey>(initial)
  const [open, setOpen] = useState<ProfileSectionKey | null>(opened ? initial : null)

  // Arriving with ?tab= on a phone: bring the open row into view.
  useEffect(() => {
    if (!opened || window.matchMedia("(min-width: 1024px)").matches) return
    document.getElementById(`profile-${initial}`)?.scrollIntoView({ block: "start" })
  }, [opened, initial])

  function choose(key: ProfileSectionKey) {
    setTab(key)
    setOpen(key)
    writeTab(key)
  }

  function toggle(key: ProfileSectionKey) {
    if (open === key) {
      setOpen(null)
      writeTab(null)
      return
    }
    setOpen(key)
    setTab(key)
    writeTab(key)
    // The row above may have just collapsed: keep the tapped row under the finger.
    requestAnimationFrame(() => {
      const row = document.getElementById(`profile-${key}`)
      if (row && row.getBoundingClientRect().top < 64) row.scrollIntoView({ block: "start" })
    })
  }

  return (
    <>
      {/* Wide screens: tabs. Six of them (D45) wrap rather than run under the phone preview at 1280px. */}
      <div role="tablist" aria-label="Profile sections" className="rise mb-6 flex flex-wrap gap-1.5 max-lg:hidden [--i:1]">
        {PROFILE_SECTIONS.map((key) => {
          const { label, icon: Icon } = META[key]
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`profile-tab-${key}`}
              aria-selected={tab === key}
              aria-controls={`profile-panel-${key}`}
              onClick={() => choose(key)}
              className={cn(
                "pressable inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold",
                tab === key
                  ? "bg-brand-black text-white shadow-sm"
                  : "border bg-white text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </button>
          )
        })}
      </div>

      {/* Details and Socials fill the content column (as wide as the Publish banner and the tabs);
          the other panels keep a 768px reading width. */}
      <div className="flex flex-col gap-3 lg:block">
        {PROFILE_SECTIONS.map((key, i) => {
          const { label, hint, icon: Icon } = META[key]
          const expanded = open === key
          return (
            <section
              key={key}
              id={`profile-${key}`}
              className="rise scroll-mt-[calc(3.25rem+0.75rem+env(safe-area-inset-top))]"
              style={{ "--i": i + 1 } as CSSProperties}
            >
              {/* Phones/tablets: the row. */}
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={`profile-panel-${key}`}
                onClick={() => toggle(key)}
                className={cn(
                  "pressable flex min-h-16 w-full max-w-3xl items-center gap-3 rounded-2xl border bg-white px-4 py-3 text-left transition-colors lg:hidden",
                  expanded && "border-foreground/25",
                )}
              >
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-black text-brand-lime"
                >
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base leading-tight font-semibold">{label}</span>
                  <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                    {expanded ? hint : status[key]}
                  </span>
                </span>
                <ChevronDownIcon
                  aria-hidden
                  className={cn(
                    "size-5 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
                    expanded && "rotate-180",
                  )}
                />
              </button>
              {/* Always mounted; shown by tab (wide) or row (phones). */}
              <div
                id={`profile-panel-${key}`}
                role="region"
                aria-label={label}
                className={cn(
                  "max-lg:pt-3",
                  key === "details" || key === "socials" ? "w-full" : "max-w-3xl",
                  expanded ? "max-lg:block" : "max-lg:hidden",
                  tab === key ? "lg:block" : "lg:hidden",
                )}
              >
                {panels[key]}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}
