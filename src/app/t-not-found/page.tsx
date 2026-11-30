import type { Metadata } from "next"
import Link from "next/link"
import { QrCodeIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Code not active", robots: { index: false } }

export default function CodeNotFoundPage() {
  return (
    <main className="safe-px flex min-h-dvh flex-col items-center justify-center gap-4 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-muted">
        <QrCodeIcon className="size-6" aria-hidden />
      </span>
      <h1 className="text-2xl font-bold">This code isn&apos;t active</h1>
      <p className="max-w-sm text-muted-foreground">
        The QR code or NFC tag you scanned isn&apos;t linked to a live restaurant page. Please ask the staff for
        help.
      </p>
      <Button asChild variant="outline">
        <Link href="/">
          Go to <Logo className="text-base" />
        </Link>
      </Button>
    </main>
  )
}
