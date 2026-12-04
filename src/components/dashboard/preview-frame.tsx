"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react"
import { AlertTriangleIcon, CheckIcon, CopyIcon, DownloadIcon, RotateCwIcon, Share2Icon, SmartphoneIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { SwapLabel } from "@/components/ui/swap-label"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { onPreviewDirty, onPreviewSaved } from "./preview-events"

/** A standard phone viewport (CSS px). The page renders at this size and is scaled down to fit. */
const device = { width: 390, height: 844 } as const

/** Bezel thickness in px. */
const BEZEL = 9
const LOAD_TIMEOUT_MS = 15_000
const RELOAD_DEBOUNCE_MS = 800

type Status = "loading" | "ready" | "error"
export type PreviewPage = "home" | "menu"

/**
 * The guest home page in a phone frame, rendered at a true phone viewport and scaled to fit.
 * No toolbar (owner request): guests' own "View menu" link works inside the frame, and the
 * preview reloads itself after every save, keeping its scroll position.
 *
 * Sizing is pure CSS (no layout shift): the phone is as wide as the panel allows, capped so its
 * height fits in `100dvh - reserve` (reserve = everything else that must stay on screen) and never
 * scaled above 100%. JS only reads the resulting width to set the iframe's scale.
 * Framing is same-origin only (see next.config.ts); framed views aren't counted as visits.
 */
export function PreviewFrame({
  slug,
  version,
  reserve,
  page = "home",
}: {
  slug: string
  version?: string
  reserve: number
  /** Which guest page to show: the restaurant page or its menu. */
  page?: PreviewPage
}) {
  const [status, setStatus] = useState<Status>("loading")
  const [scale, setScale] = useState<number | null>(null)
  const [dirty, setDirty] = useState<Record<string, boolean>>({})

  const screenRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const scrollMemory = useRef(0)
  const loadTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const path = `/b/${slug}${page === "menu" ? "/menu" : ""}`
  const isDirty = Object.values(dirty).some(Boolean)

  // Scale = rendered screen width / device width. The screen's size comes from CSS.
  useEffect(() => {
    const el = screenRef.current
    if (!el) return
    const update = () => setScale(el.clientWidth > 0 ? el.clientWidth / device.width : null)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  /** Load watchdog, only while the frame is on screen (a hidden panel doesn't load its lazy frame). */
  const watch = useCallback(() => {
    clearTimeout(loadTimer.current)
    if (!screenRef.current || screenRef.current.offsetParent === null) return
    loadTimer.current = setTimeout(() => setStatus((s) => (s === "loading" ? "error" : s)), LOAD_TIMEOUT_MS)
  }, [])

  const reload = useCallback(() => {
    const frame = frameRef.current
    if (!frame) return
    try {
      scrollMemory.current = frame.contentWindow?.scrollY ?? 0
    } catch {
      // Not same-origin (shouldn't happen): start from the top.
    }
    setStatus("loading")
    watch()
    try {
      frame.contentWindow?.location.reload()
    } catch {
      frame.src = path
    }
  }, [path, watch])

  const scheduleReload = useCallback(() => {
    clearTimeout(reloadTimer.current)
    reloadTimer.current = setTimeout(reload, RELOAD_DEBOUNCE_MS)
  }, [reload])

  // Reload after a save: when the server sends a new version, or when a form says it saved.
  const firstVersion = useRef(version)
  useEffect(() => {
    if (version === firstVersion.current) return
    firstVersion.current = version
    scheduleReload()
  }, [version, scheduleReload])
  useEffect(() => onPreviewSaved(scheduleReload), [scheduleReload])
  useEffect(() => onPreviewDirty(({ source, dirty: d }) => setDirty((prev) => ({ ...prev, [source]: d }))), [])

  // Watchdog for the first load; clean every timer on unmount.
  useEffect(() => {
    watch()
    return () => {
      clearTimeout(loadTimer.current)
      clearTimeout(reloadTimer.current)
    }
  }, [watch])

  function onFrameLoad() {
    clearTimeout(loadTimer.current)
    const frame = frameRef.current
    try {
      if (frame) {
        phoneLook(frame)
        lockNavigation(frame, path)
      }
      if (scrollMemory.current > 0) frame?.contentWindow?.scrollTo({ top: scrollMemory.current, behavior: "instant" })
      scrollMemory.current = 0
    } catch {
      // Not same-origin (shouldn't happen): leave the defaults.
    }
    setStatus("ready")
  }

  // Phone geometry. Everything inside scales with the phone's width (container query units).
  const phoneStyle = {
    "--bezel": `${BEZEL}px`,
    width: `min(100%, ${device.width + 2 * BEZEL}px, calc((100dvh - ${reserve}px - ${2 * BEZEL}px) * ${device.width / device.height} + ${2 * BEZEL}px))`,
  } as CSSProperties

  return (
    // Phone: bezel → screen. Container queries size the island, home bar and radii from the phone width.
    <div className="@container mx-auto" style={phoneStyle}>
      <div className="rounded-[calc(12.5cqw+var(--bezel))] bg-brand-black p-(--bezel) shadow-[0_20px_50px_rgb(17_17_17/0.2),inset_0_0_0_1px_rgb(255_255_255/0.08)]">
        <div
          ref={screenRef}
          className="relative isolate overflow-hidden rounded-[12.5cqw] bg-background"
          style={{ aspectRatio: `${device.width} / ${device.height}` }}
        >
          <iframe
            ref={frameRef}
            src={path}
            title={`Live preview of your public ${page === "menu" ? "menu" : "restaurant page"}, as guests see it on a phone`}
            sandbox="allow-scripts allow-same-origin"
            loading="lazy"
            onLoad={onFrameLoad}
            className={cn("absolute top-0 left-0 origin-top-left border-0 bg-background", scale === null && "invisible")}
            style={{ width: device.width, height: device.height, transform: `scale(${scale ?? 1})` }}
          />

          {/* Loading shimmer, shaped like the guest page. */}
          {status === "loading" || scale === null ? (
            <div aria-hidden className="absolute inset-0 z-10 bg-background">
              <div className="h-[38cqw] animate-pulse bg-muted motion-reduce:animate-none" />
              <div className="-mt-[8cqw] flex flex-col items-center gap-[3cqw] px-[6cqw]">
                <div className="size-[18cqw] animate-pulse rounded-[5cqw] bg-muted ring-4 ring-background motion-reduce:animate-none" />
                <div className="h-[5cqw] w-1/2 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
                <div className="h-[3.5cqw] w-1/3 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
                <div className="mt-[3cqw] grid w-full grid-cols-2 gap-[3cqw]">
                  <div className="h-[12cqw] animate-pulse rounded-[4cqw] bg-muted motion-reduce:animate-none" />
                  <div className="h-[12cqw] animate-pulse rounded-[4cqw] bg-muted motion-reduce:animate-none" />
                </div>
                <div className="h-[24cqw] w-full animate-pulse rounded-[4cqw] bg-muted motion-reduce:animate-none" />
              </div>
            </div>
          ) : null}

          {status === "error" ? (
            <div role="alert" className="absolute inset-0 z-20 grid place-items-center bg-background p-6 text-center">
              <div className="flex flex-col items-center gap-3">
                <span className="grid size-11 place-items-center rounded-full bg-muted">
                  <AlertTriangleIcon className="size-5 text-muted-foreground" aria-hidden />
                </span>
                <p className="font-heading font-semibold">Couldn&apos;t load preview</p>
                <Button type="button" variant="outline" className="min-h-11 rounded-full bg-white" onClick={reload}>
                  <RotateCwIcon aria-hidden />
                  Retry
                </Button>
              </div>
            </div>
          ) : null}

          {/* Bottom fade: there's more page below. */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[14cqw] bg-gradient-to-t from-background to-transparent"
          />
          {/* Dynamic island and home indicator. */}
          <span
            aria-hidden
            className="pointer-events-none absolute top-[2.6cqw] left-1/2 z-30 h-[8.4cqw] w-[30cqw] -translate-x-1/2 rounded-full bg-brand-black"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-[2cqw] left-1/2 z-30 h-[max(4px,1.3cqw)] w-[34cqw] -translate-x-1/2 rounded-full bg-brand-black/80"
          />

          <div aria-live="polite" className="absolute inset-x-0 bottom-[6cqw] z-30 flex justify-center px-3">
            {isDirty ? (
              <p className="rounded-full bg-brand-black/85 px-3 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur">
                Preview shows the saved version
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
/**
 * Phone look inside the (same-origin) frame: no visible scrollbar, and scrolling never chains
 * out to the dashboard. Set via CSSOM (no injected <style>, so the CSP is untouched).
 */
/**
 * Phone look inside the frame: no scrollbar, no scroll chaining. Added as a constructable
 * stylesheet, not inline styles on <html>: that would change the server-rendered markup React
 * hydrates against (hydration mismatch warning), and CSSOM isn't blocked by our CSP.
 */
function phoneLook(frame: HTMLIFrameElement) {
  const win = frame.contentWindow as (Window & typeof globalThis) | null
  const doc = frame.contentDocument
  if (!win || !doc) return
  const sheet = new win.CSSStyleSheet()
  sheet.replaceSync("html { scrollbar-width: none; overscroll-behavior: contain; }")
  doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet]
}

/**
 * View-only preview (owner request): guests' links (menu, maps, WhatsApp, other pages) do
 * nothing inside the frame, and if the page changes anyway (swipe navigation, back/forward)
 * it snaps back to the previewed page. Scrolling and in-page panels still work.
 */
function lockNavigation(frame: HTMLIFrameElement, path: string) {
  const win = frame.contentWindow
  const doc = frame.contentDocument
  if (!win || !doc) return
  doc.addEventListener(
    "click",
    (e) => {
      const link = (e.target as Element | null)?.closest?.("a[href]")
      if (!link || link.getAttribute("href")?.startsWith("#")) return
      e.preventDefault()
      e.stopPropagation()
    },
    true,
  )
  const timer = win.setInterval(() => {
    if (win.location.pathname !== path) {
      win.clearInterval(timer)
      win.location.replace(path)
    }
  }, 400)
}

/** Clipboard with a fallback for browsers or contexts that block the async API. */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement("textarea")
    area.value = text
    area.setAttribute("readonly", "")
    area.style.position = "fixed"
    area.style.opacity = "0"
    document.body.appendChild(area)
    area.select()
    let ok = false
    try {
      ok = document.execCommand("copy")
    } catch {
      ok = false
    }
    area.remove()
    return ok
  }
}

const noop = () => () => {}

/** "Check it on your phone": QR of the real public URL, copy, download PNG and native share. */
export function ShareCard({ url, qrDataUrl, fileName }: { url: string; qrDataUrl: string; fileName: string }) {
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const canShare = useSyncExternalStore(
    noop,
    () => typeof navigator.share === "function",
    () => false,
  )
  const shown = url.replace(/^https?:\/\//, "")

  useEffect(() => () => clearTimeout(copiedTimer.current), [])

  async function copy() {
    if (!(await copyText(url))) return
    setCopied(true)
    clearTimeout(copiedTimer.current)
    copiedTimer.current = setTimeout(() => setCopied(false), 2000)
  }

  async function download() {
    const img = new Image()
    img.src = qrDataUrl
    await img.decode()
    const size = 1024
    const canvas = document.createElement("canvas")
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, size, size)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(img, 0, 0, size, size)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"))
    if (!blob) return
    const href = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = href
    a.download = fileName
    a.click()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
  }

  async function share() {
    try {
      await navigator.share({ title: "Our menu on Mooko", url })
    } catch {
      // Cancelled by the user: nothing to do.
    }
  }

  return (
    <div className="flex items-center gap-4 rounded-2xl bg-white p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]">
      {/* eslint-disable-next-line @next/next/no-img-element -- generated data: URL */}
      <img
        src={qrDataUrl}
        alt={`QR code for ${url}`}
        width={96}
        height={96}
        className="size-24 shrink-0 rounded-xl bg-white ring-1 ring-black/[0.08] [image-rendering:pixelated]"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <SmartphoneIcon className="size-4 shrink-0" aria-hidden /> Check it on your phone
          </p>
          <p className="truncate text-xs text-muted-foreground" title={shown}>
            {shown}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            className="min-h-10 min-w-0 flex-1 rounded-full bg-white px-3 pointer-coarse:min-h-11"
            onClick={copy}
          >
            {copied ? <CheckIcon className="text-emerald-600" aria-hidden /> : <CopyIcon aria-hidden />}
            <SwapLabel swapped={copied} base="Copy link" alt="Copied" />
            <span className="sr-only" aria-live="polite">
              {copied ? "Link copied" : ""}
            </span>
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-10 rounded-full pointer-coarse:size-11"
                aria-label="Download QR code (PNG)"
                onClick={() => void download()}
              >
                <DownloadIcon aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Download QR</TooltipContent>
          </Tooltip>
          {canShare ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-10 rounded-full pointer-coarse:size-11"
                  aria-label="Share link"
                  onClick={() => void share()}
                >
                  <Share2Icon aria-hidden />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Share</TooltipContent>
            </Tooltip>
          ) : null}
        </div>
      </div>
    </div>
  )
}
