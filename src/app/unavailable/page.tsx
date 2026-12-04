import type { Metadata } from "next"
import Link from "next/link"
import { CoffeeIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Temporarily unavailable", robots: { index: false } }

/**
 * Where a restaurant's page, menu, feedback form and QR/NFC links land while its subscription
 * is lapsed (past the 7-day grace) or suspended. Friendly, and deliberately shows no restaurant
 * data. Printed codes keep their links, so everything returns the moment it's reactivated.
 */
export default function UnavailablePage() {
  return (
    <main className="safe-px flex min-h-dvh flex-col items-center justify-center gap-4 py-12 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-brand-lime text-brand-black">
        <CoffeeIcon className="size-7" aria-hidden />
      </span>
      <h1 className="text-h1 font-bold text-balance">This page is taking a short break</h1>
      <p className="max-w-sm text-pretty text-muted-foreground">
        The restaurant&apos;s page is temporarily unavailable. Please ask the staff for the menu or the Wi-Fi, or try again a
        little later.
      </p>
      <Button asChild variant="outline" className="min-h-11">
        <Link href="/">
          Go to <Logo className="text-base" />
        </Link>
      </Button>
      <p className="mt-6 max-w-sm text-sm text-muted-foreground">
        Own this restaurant?{" "}
        <Link
          href="/login?next=%2Fdashboard%2Fsettings%2Fbilling"
          className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4"
        >
          Sign in to bring it back
        </Link>
      </p>
    </main>
  )
}
