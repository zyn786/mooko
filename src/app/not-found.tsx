import type { Metadata } from "next"
import Link from "next/link"
import { CompassIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Page not found", robots: { index: false } }

export default function NotFound() {
  return (
    <main className="safe-px flex min-h-dvh flex-col items-center justify-center gap-4 py-12 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-brand-lime text-brand-black">
        <CompassIcon className="size-7" aria-hidden />
      </span>
      <p className="text-sm font-semibold text-muted-foreground">Error 404</p>
      <h1 className="text-h1 -mt-2 font-bold text-balance">Page not found</h1>
      <p className="max-w-sm text-pretty text-muted-foreground">
        This link doesn&apos;t go anywhere. It may have been mistyped, or the page has moved.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild className="min-h-11">
          <Link href="/">
            Go to <Logo inverted className="text-base" />
          </Link>
        </Button>
        <Button asChild variant="outline" className="min-h-11">
          <Link href="/dashboard">Owner dashboard</Link>
        </Button>
      </div>
    </main>
  )
}
