/* Mooko service worker — hand-written so the caching rules stay auditable.
 *
 * Caches ONLY public, non-personal assets:
 *   - the offline page, icons and manifest (precached)
 *   - hashed Next.js build assets under /_next/static (cache-first, immutable)
 *   - public Cloudinary images (stale-while-revalidate, capped)
 *   - restaurant guest pages /b/<slug> and /b/<slug>/menu (network-first; the last copy is shown
 *     when the network is down or slower than 3.5 s). These pages carry no cookies or personal
 *     data; the Wi-Fi password comes from /api/wifi, which is never cached.
 * Never caches: /api, /dashboard, /super-admin, /auth, /staff, login/register/onboarding pages, scan links,
 * React Server Component payloads, or any non-GET request. No offline queues.
 *
 * Web push (V2 notifications): shows the title and body the server sent and opens its link,
 * which must be a path on this site. Nothing about the message is stored here.
 */
// Bump on any change, including CSP header changes: browsers only re-install the worker (and pick up
// its new CSP) when this file's bytes change.
const VERSION = "v9"
const STATIC_CACHE = `mooko-static-${VERSION}`
const IMAGE_CACHE = `mooko-images-${VERSION}`
const PAGE_CACHE = `mooko-pages-${VERSION}`
const OFFLINE_URL = "/offline"
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png", "/manifest.webmanifest"]
const MAX_IMAGES = 150
const MAX_PAGES = 20
const SLOW_NETWORK_MS = 3500
const GUEST_PAGE = /^\/b\/[a-z0-9-]+(\/menu)?\/?$/

const PRIVATE_PREFIXES = [
  "/api/", "/dashboard", "/super-admin", "/auth/", "/login", "/forgot-password", "/t/", "/register", "/onboarding",
  // V2 counter (PIN staff): per-device, signed-in screens.
  "/staff",
  // V2 customer profile: personal data behind the customer cookie ("/me/" so "/menu…" isn't caught).
  "/me/",
  // V2 table orders: the table menu with its cart, and a guest's live order status.
  "/o/", "/orders/",
  // V2 broadcasts: one-tap unsubscribe pages (the link is a personal token).
  "/u/",
]

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)))
  // Do not skipWaiting automatically: the page asks the user before updating.
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([STATIC_CACHE, IMAGE_CACHE, PAGE_CACHE])
      for (const key of await caches.keys()) {
        if (key.startsWith("mooko-") && !keep.has(key)) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting()
  if (event.data === "CLEAR_RUNTIME_CACHES")
    event.waitUntil(Promise.all([caches.delete(IMAGE_CACHE), caches.delete(PAGE_CACHE)]))
})

function isPrivate(url) {
  return PRIVATE_PREFIXES.some((p) => url.pathname === p.replace(/\/$/, "") || url.pathname.startsWith(p))
}

async function trimImages() {
  const cache = await caches.open(IMAGE_CACHE)
  const keys = await cache.keys()
  for (let i = 0; i < keys.length - MAX_IMAGES; i++) await cache.delete(keys[i])
}

function isIconRequest(request) {
  return new URL(request.url).pathname.startsWith("/icons/")
}

async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) return cached
  const response = await fetch(request)
  // Only content-hashed build files (served "immutable") are safe to keep forever. Dev servers
  // reuse chunk names across rebuilds, so caching those would pin old CSS/JS.
  const immutable = (response.headers.get("Cache-Control") || "").includes("immutable")
  if (response.ok && (immutable || isIconRequest(request))) {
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

/** Guest page: network-first. Offline or slower than SLOW_NETWORK_MS → last saved copy. */
async function guestPage(request) {
  const cache = await caches.open(PAGE_CACHE)
  const key = new URL(request.url).pathname.replace(/\/$/, "")
  const network = fetch(request).then(async (response) => {
    const html = (response.headers.get("Content-Type") || "").includes("text/html")
    if (response.ok && !response.redirected && html) {
      await cache.put(key, response.clone())
      const keys = await cache.keys()
      for (let i = 0; i < keys.length - MAX_PAGES; i++) await cache.delete(keys[i])
    } else {
      await cache.delete(key) // page gone, unpublished or redirected: forget the old copy
    }
    return response
  })
  const cached = await cache.match(key)
  if (!cached) return network.catch(() => offlinePage())
  const slow = new Promise((resolve) => setTimeout(() => resolve(cached), SLOW_NETWORK_MS))
  return Promise.race([network.catch(() => cached), slow])
}

async function offlinePage() {
  return (await caches.match(OFFLINE_URL)) || new Response("You are offline.", { status: 503 })
}

async function networkWithOfflineFallback(request) {
  try {
    return await fetch(request)
  } catch {
    return offlinePage()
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

  if (request.mode === "navigate" && GUEST_PAGE.test(url.pathname) && !url.search) {
    event.respondWith(guestPage(request))
    return
  }

  // Other public pages are not stored; show the offline page if unreachable.
  if (request.mode === "navigate") event.respondWith(networkWithOfflineFallback(request))
})

// ---------------------------------------------------------------------------------------------
// Web push (V2 notifications)
// ---------------------------------------------------------------------------------------------
function pushPath(value) {
  // Only paths on this site: a message can never open another origin.
  return typeof value === "string" && /^\/(?!\/)[^\s\\]*$/.test(value) ? value : "/me"
}

self.addEventListener("push", (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = {}
  }
  const title = typeof data.title === "string" && data.title ? data.title.slice(0, 120) : "Mooko"
  const body = typeof data.body === "string" ? data.body.slice(0, 300) : ""
  // Broadcasts carry a one-tap unsubscribe path (only /api/unsubscribe/<id> on this site).
  const unsubscribe =
    typeof data.unsubscribe === "string" && /^\/api\/unsubscribe\/[0-9a-f-]{36}$/.test(data.unsubscribe) ? data.unsubscribe : null
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: typeof data.tag === "string" ? data.tag.slice(0, 100) : undefined,
      data: { url: pushPath(data.url), unsubscribe },
      actions: unsubscribe ? [{ action: "stop", title: "Stop offers" }] : [],
    }),
  )
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const data = event.notification.data || {}
  if (event.action === "stop" && typeof data.unsubscribe === "string") {
    // One tap: unsubscribe without opening the app, then say so.
    event.waitUntil(
      fetch(data.unsubscribe, { method: "POST", credentials: "omit" })
        .then((res) =>
          self.registration.showNotification(res.ok ? "Offers stopped" : "Couldn't stop offers", {
            body: res.ok
              ? `You won't get offers from ${event.notification.title.split(" · ")[0]} as notifications any more.`
              : "Open the message and try again.",
            icon: "/icons/icon-192.png",
            badge: "/icons/icon-192.png",
            tag: event.notification.tag || undefined,
            data: { url: res.ok ? "/me" : pushPath(data.url) },
          }),
        )
        .catch(() => undefined),
    )
    return
  }
  const target = new URL(pushPath(event.notification.data && event.notification.data.url), self.location.origin)
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
      for (const client of windows) {
        if (new URL(client.url).pathname === target.pathname && "focus" in client) return client.focus()
      }
      return self.clients.openWindow(target.href)
    })(),
  )
})