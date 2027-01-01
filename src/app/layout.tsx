import type { Metadata, Viewport } from "next"
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google"
import { Suspense } from "react"
import { ServiceWorkerRegistrar } from "@/components/pwa/service-worker"
import { KeepPlace } from "@/components/keep-place"
import { NavMarker } from "@/components/nav-marker"
import { PageTransition } from "@/components/page-transition-root"
import { Toaster } from "@/components/ui/sonner"
import { SITE_URL, TAGLINE } from "@/config/site"
import "./globals.css"

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" })
// Wi-Fi passwords, NFC tag IDs, codes (docs/DESIGN_BASE.md). Not preloaded (perf 2026-12-11): only
// the dashboard, admin and the guest Wi-Fi sheet use it, so other pages skip the ~27 KB download.
const mono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
  preload: false,
})
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
})

export const metadata: Metadata = {
  // Canonical host for canonical links, Open Graph and Twitter URLs. Each public page declares
  // its own canonical (no layout-wide default: a relative "./" resolves the home page's duplicate
  // /index path to itself). The home page renders its own <link> to keep the trailing slash.
  metadataBase: new URL(SITE_URL),
  title: { default: `Mooko — ${TAGLINE}`, template: "%s · Mooko" },
  description:
    "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap.",
  applicationName: "Mooko",
  appleWebApp: { capable: true, title: "Mooko", statusBarStyle: "default" },
  icons: { apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }] },
  formatDetection: { telephone: false },
  openGraph: { type: "website", siteName: "Mooko", locale: "en_PK" },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = {
  themeColor: "#111111",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${jakarta.variable} ${mono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <KeepPlace />
        {/* Reads the pathname, unknown while a dynamic page is prerendered. */}
        <Suspense fallback={null}>
          <NavMarker />
        </Suspense>
        <PageTransition />
        {children}
        <Toaster position="top-center" />
        <ServiceWorkerRegistrar />
      </body>
    </html>
  )
}
