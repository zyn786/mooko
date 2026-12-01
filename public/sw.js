/* Mooko service worker — hand-written so the caching rules stay auditable.
 *
 * Caches ONLY public, non-personal assets:
 *   - the offline page, icons and manifest (precached)
 *   - hashed Next.js build assets under /_next/static (cache-first, immutable)
 *   - public Cloudinary images (stale-while-revalidate, capped)
 * Never caches: /api, /dashboard, /super-admin, /auth, login/register/onboarding pages, scan links,
 * React Server Component payloads, or any non-GET request. No offline queues.
 */
const VERSION = "v1"
const STATIC_CACHE = `mooko-static-${VERSION}`
const IMAGE_CACHE = `mooko-images-${VERSION}`
const OFFLINE_URL = "/offline"
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png", "/manifest.webmanifest"]
const MAX_IMAGES = 150

const PRIVATE_PREFIXES = [
  "/api/", "/dashboard", "/super-admin", "/auth/", "/login", "/forgot-password", "/t/", "/register", "/onboarding",
]

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)))
  // Do not skipWaiting automatically: the page asks the user before updating.
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([STATIC_CACHE, IMAGE_CACHE])
      for (const key of await caches.keys()) {
        if (key.startsWith("mooko-") && !keep.has(key)) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting()
  if (event.data === "CLEAR_RUNTIME_CACHES") event.waitUntil(caches.delete(IMAGE_CACHE))
})

function isPrivate(url) {
  return PRIVATE_PREFIXES.some((p) => url.pathname === p.replace(/\/$/, "") || url.pathname.startsWith(p))
}

async function trimImages() {
  const cache = await caches.open(IMAGE_CACHE)
  const keys = await cache.keys()
  for (let i = 0; i < keys.length - MAX_IMAGES; i++) await cache.delete(keys[i])
}

async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) {
    const cache = await caches.open(STATIC_CACHE)
    cache.put(request, response.clone())
  }
  return response
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(IMAGE_CACHE)
  const cached = await cache.match(request)
  const network = fetch(request)
    .then((response) => {
      if (response.ok || response.type === "opaque") {
        cache.put(request, response.clone()).then(trimImages)
      }
      return response
    })
    .catch(() => cached)
  return cached || network
}

async function networkWithOfflineFallback(request) {
  try {
    return await fetch(request)
  } catch {
    return (await caches.match(OFFLINE_URL)) || new Response("You are offline.", { status: 503 })
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET") return
  const url = new URL(request.url)

  // Public restaurant photos from Cloudinary.
  if (url.origin === "https://res.cloudinary.com" && request.destination === "image") {
    event.respondWith(staleWhileRevalidate(request))
    return
  }
  if (url.origin !== self.location.origin) return

  // Private areas and RSC payloads: always network; offline page for failed navigations.
  if (isPrivate(url) || request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    if (request.mode === "navigate") event.respondWith(networkWithOfflineFallback(request))
    return
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request))
    return
  }

  // Public pages are not stored (they change); show the offline page if unreachable.
  if (request.mode === "navigate") event.respondWith(networkWithOfflineFallback(request))
})
