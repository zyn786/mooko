import Link from "next/link"
import { SearchXIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

export default function RestaurantNotFound() {
  return (
    <main className="safe-px flex min-h-dvh flex-col items-center justify-center gap-4 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-muted">
        <SearchXIcon className="size-6" aria-hidden />
      </span>
      <h1 className="text-2xl font-bold">This page isn&apos;t available</h1>
      <p className="max-w-sm text-muted-foreground">
        The restaurant may have moved to a new address or isn&apos;t published yet. Try scanning the QR code
        again.
      </p>
      <Button asChild variant="outline">
        <Link href="/">
          Go to <Logo className="text-base" />
        </Link>
      </Button>
    </main>
  )
}
