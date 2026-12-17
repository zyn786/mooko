"use client"

/**
 * Tiny external store for PWA install state. Captures Chrome/Edge/Samsung's
 * `beforeinstallprompt` as early as possible (this module is imported by the root
 * layout's registrar) so a later click can show the native install dialog.
 */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export type InstallPlatform = "ios" | "android" | "desktop"

export type InstallState = {
  /** Which install steps fit this device. */
  platform: InstallPlatform
  /** Browser offered a native install prompt (Android/desktop Chromium). */
  canPrompt: boolean
  /** iPhone/iPad: installation is manual via Share → Add to Home Screen. */
  isIOS: boolean
  /** Already running as an installed app. */
  standalone: boolean
  dismissed: boolean
}

const DISMISS_KEY = "mooko-install-dismissed"
let deferred: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()
let snapshot: InstallState = {
  platform: "android",
  canPrompt: false,
  isIOS: false,
  standalone: false,
  dismissed: false,
}
const SERVER_SNAPSHOT: InstallState = {
  platform: "android",
  canPrompt: false,
  isIOS: false,
  standalone: true,
  dismissed: true,
}

function compute(): InstallState {
  const ua = navigator.userAgent
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1)
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  let dismissed = false
  try {
    dismissed = localStorage.getItem(DISMISS_KEY) === "1"
  } catch {
    // storage blocked
  }
  const platform: InstallPlatform = isIOS ? "ios" : /Android/i.test(ua) ? "android" : "desktop"
  return {
    platform,
    canPrompt: deferred !== null,
    isIOS,
    standalone,
    dismissed,
  }
}

function emit() {
  const next = compute()
  if (JSON.stringify(next) !== JSON.stringify(snapshot)) snapshot = next
  listeners.forEach((l) => l())
}

if (typeof window !== "undefined") {
  snapshot = compute()
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault() // show our own button instead of the mini-infobar
    deferred = event as BeforeInstallPromptEvent
    emit()
  })
  window.addEventListener("appinstalled", () => {
    deferred = null
    emit()
  })
}

export const installStore = {
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getSnapshot: () => snapshot,
  getServerSnapshot: () => SERVER_SNAPSHOT,
  async prompt(): Promise<boolean> {
    if (!deferred) return false
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    deferred = null
    emit()
    return outcome === "accepted"
  },
  dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, "1")
    } catch {
      // storage blocked
    }
    emit()
  },
}
