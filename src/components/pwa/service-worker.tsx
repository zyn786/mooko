"use client"

import { useEffect } from "react"
import { toast } from "sonner"
// Loaded with the registrar (root layout) so `beforeinstallprompt` is captured early.
import "./install-store"

/**
 * Registers /sw.js in production. When a new version is waiting, asks the user before
 * switching (never reloads under them mid-task).
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return
    // Reload only after the user accepted an update — the first install also fires
    // `controllerchange` (clients.claim) and must not reload a first-time visitor.
    let updateAccepted = false
    let reloading = false
    // An update only exists if an older worker already controlled this page when it loaded.
    // Checking `controller` later is unreliable: Safari reports a first install as "installed"
    // after clients.claim(), which made first-time visitors see the update toast.
    const hadController = Boolean(navigator.serviceWorker.controller)

    const promptUpdate = (worker: ServiceWorker) => {
      toast("A new version of Mooko is available.", {
        id: "sw-update",
        duration: Infinity,
        action: {
          label: "Refresh",
          onClick: () => {
            updateAccepted = true
            worker.postMessage("SKIP_WAITING")
          },
        },
      })
    }

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!updateAccepted || reloading) return
      reloading = true
      window.location.reload()
    })

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        if (registration.waiting && hadController) promptUpdate(registration.waiting)
        registration.addEventListener("updatefound", () => {
          const installing = registration.installing
          installing?.addEventListener("statechange", () => {
            if (installing.state === "installed" && hadController) promptUpdate(installing)
          })
        })
        // Check for updates when the app comes back to the foreground.
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") void registration.update()
        })
      })
      .catch((error) => console.error("[sw] registration failed", error))
  }, [])
  return null
}

/** Ask the service worker to drop runtime caches (used on sign-out). */
export function clearRuntimeCaches() {
  try {
    navigator.serviceWorker?.controller?.postMessage("CLEAR_RUNTIME_CACHES")
  } catch {
    // ignore
  }
}
