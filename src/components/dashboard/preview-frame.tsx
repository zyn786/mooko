"use client"

import { useState } from "react"
import { CheckIcon, CopyIcon, ExternalLinkIcon, RotateCwIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"

const VIEWS = [
  { key: "home", label: "Home", suffix: "" },
  { key: "menu", label: "Menu", suffix: "/menu" },
] as const

/**
 * The guest page inside a phone frame (320px wide — our smallest supported screen).
 * Framing is same-origin only (see next.config.ts); framed views aren't counted as visits.
 */
/** `version` (the restaurant's updated_at) reloads the frame after each save, so edits show at once. */
export function PreviewFrame({ slug, version }: { slug: string; version?: string }) {
  const [view, setView] = useState<(typeof VIEWS)[number]["key"]>("home")
  const [nonce, setNonce] = useState(0)
  const path = `/b/${slug}${VIEWS.find((v) => v.key === view)!.suffix}`

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full items-center justify-between gap-2">
        <div role="tablist" aria-label="Preview page" className="flex rounded-full bg-muted p-1">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              type="button"
              role="tab"
              aria-selected={view === v.key}
              onClick={() => setView(v.key)}
              className={cn(
                "pressable min-h-11 rounded-full px-4 text-sm font-semibold",
                view === v.key ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label="Reload preview"
            onClick={() => setNonce((n) => n + 1)}
          >
            <RotateCwIcon aria-hidden />
          </Button>
          <Button asChild variant="ghost" size="icon" className="rounded-full">
            <a href={path} target="_blank" rel="noopener" aria-label="Open the public page in a new tab">
              <ExternalLinkIcon aria-hidden />
            </a>
          </Button>
        </div>
      </div>

      <div className="relative rounded-[46px] bg-brand-black p-2.5 shadow-[0_24px_60px_rgb(17_17_17/0.22)]">
        <span aria-hidden className="absolute top-4 left-1/2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-brand-black" />
        <div className="h-[clamp(420px,calc(100dvh-18rem),640px)] w-[320px] overflow-hidden rounded-[36px] bg-background">
          <iframe
            key={`${path}-${nonce}-${version ?? ""}`}
            src={path}
            title={`Live preview: ${view === "home" ? "restaurant page" : "menu"}`}
            className="size-full border-0"
            loading="lazy"
            onLoad={(e) => {
              // Phone look: hide the scrollbar but keep wheel/touch scrolling. Same-origin
              // frame, set via CSSOM (no injected <style>, so the CSP is untouched).
              try {
                const root = e.currentTarget.contentDocument?.documentElement
                if (root) root.style.scrollbarWidth = "none"
              } catch {
                // Not same-origin (shouldn't happen): leave the default scrollbar.
              }
            }}
          />
        </div>
      </div>
    </div>
  )
}

export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 w-full bg-white"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url)
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        } catch {
          // Clipboard blocked: the link is shown above for manual copying.
        }
      }}
    >
      {copied ? <CheckIcon className="pop" aria-hidden /> : <CopyIcon aria-hidden />}
      {copied ? "Link copied" : "Copy link"}
    </Button>
  )
}
