"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

/**
 * The installed app (home-screen icon) opens the owner area, not the marketing site.
 * The manifest's start_url is /dashboard, but iPhones and icons added before that change can
 * still open "/": send them on. Signed-out users are redirected from /dashboard to /login,
 * which links to registration. Only on launch (once per app session), so "Back to site"
 * inside the app still shows the website.
 */
const LAUNCHED_KEY = "mooko-app-launched"

export function StandaloneRedirect() {
  const router = useRouter()
  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (!standalone) return
    try {
      if (sessionStorage.getItem(LAUNCHED_KEY)) return
      sessionStorage.setItem(LAUNCHED_KEY, "1")
    } catch {
      // storage blocked: still redirect on this visit
    }
    router.replace("/dashboard")
  }, [router])
  return null
}
