"use client"

import { startTransition, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { RotateCwIcon, TriangleAlertIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * Friendly error state for route segments. "Try again" re-fetches the server data
 * (router.refresh) and re-renders the segment (reset). Never shows stack traces;
 * the digest lets support match the server log.
 */
export function RouteError({
  error,
  reset,
  homeHref = "/",
  homeLabel = "Go to homepage",
}: {
  error: Error & { digest?: string }
  reset: () => void
  homeHref?: string
  homeLabel?: string
}) {
  const router = useRouter()

  useEffect(() => {
    console.error("[route-error]", error.digest ?? error.message)
  }, [error])

  return (
    <div
      role="alert"
      className="mx-auto flex min-h-[50dvh] max-w-md flex-col items-center justify-center gap-4 px-4 py-12 text-center"
    >
      <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-brand-lime text-brand-black">
        <TriangleAlertIcon className="size-6" />
      </span>
      <div className="space-y-1.5">
        <h1 className="text-h1 font-bold">Something went wrong</h1>
        <p className="text-pretty text-muted-foreground">
          This page didn&apos;t load. It&apos;s usually a brief connection problem. Your data is safe.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          className="min-h-11"
          onClick={() =>
            startTransition(() => {
              router.refresh()
              reset()
            })
          }
        >
          <RotateCwIcon aria-hidden /> Try again
        </Button>
        <Button asChild variant="outline" className="min-h-11 bg-white">
          <Link href={homeHref}>{homeLabel}</Link>
        </Button>
      </div>
      {error.digest ? <p className="text-xs text-muted-foreground">Reference: {error.digest}</p> : null}
    </div>
  )
}
