import type { Metadata, Viewport } from "next"
import { Inter, Noto_Sans_Arabic, Plus_Jakarta_Sans } from "next/font/google"
import { ServiceWorkerRegistrar } from "@/components/pwa/service-worker"
import { LayoutShiftLogger } from "@/components/dev/layout-shift-logger"
import { NavMarker } from "@/components/nav-marker"
import { Toaster } from "@/components/ui/sonner"
import { appUrl } from "@/config/env"
import "./globals.css"

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" })
// Urdu / Arabic script (restaurant and dish names). Arabic subset only + no preload: the browser
// fetches it only when a page actually contains Urdu characters (unicode-range).
const arabic = Noto_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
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
  metadataBase: new URL(appUrl),
  title: { default: "Mooko — One tap. Everything connected.", template: "%s · Mooko" },
  description:
    "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap.",
  applicationName: "Mooko",
  appleWebApp: { capable: true, title: "Mooko", statusBarStyle: "default" },
  icons: { apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }] },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: "#111111",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${jakarta.variable} ${arabic.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <NavMarker />
        {children}
        <Toaster position="top-center" />
        <ServiceWorkerRegistrar />
        {/* Dev only: logs click-triggered layout shifts. A no-op in production. */}
        <LayoutShiftLogger />
      </body>
    </html>
  )
}
