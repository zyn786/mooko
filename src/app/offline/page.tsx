import type { Metadata } from "next"
import { WifiOffIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { ReloadButton } from "./reload-button"

export const metadata: Metadata = { title: "You're offline", robots: { index: false } }

/**
 * Precached by the service worker and shown when a page can't load without a
 * connection. Inline sizes keep it readable even if the stylesheet isn't cached.
 */
export default function OfflinePage() {
  return (
    <main
      className="safe-px flex min-h-dvh flex-col items-center justify-center gap-4 text-center"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        textAlign: "center",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <Logo />
      <span className="grid size-14 place-items-center rounded-full bg-muted" style={{ marginTop: 16 }}>
        <WifiOffIcon className="size-6" aria-hidden width={24} height={24} />
      </span>
      <h1 className="text-2xl font-bold" style={{ fontSize: 24, margin: "8px 0" }}>
        You&apos;re offline
      </h1>
      <p className="max-w-sm text-muted-foreground" style={{ maxWidth: 360, color: "#777C73" }}>
        Mooko needs an internet connection to show menus and save changes. Nothing was sent while you were offline. Check your
        connection and try again.
      </p>
      <ReloadButton />
    </main>
  )
}
