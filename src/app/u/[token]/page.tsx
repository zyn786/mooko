import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"
import { z } from "zod"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { UnsubscribeButton } from "@/features/broadcasts/components/unsubscribe-button"
import { getUnsubscribeTarget, isBroadcastsEnabled } from "@/lib/engines/notification"

export const metadata: Metadata = { title: "Stop offers", robots: { index: false, follow: false } }

/** One-tap unsubscribe from a restaurant's broadcasts (V2, M9). The link is one message's id. */
export default function UnsubscribePage({ params }: PageProps<"/u/[token]">) {
  if (!isBroadcastsEnabled()) notFound()
  return (
    <main className="safe-px mx-auto min-h-dvh max-w-md py-6">
      <header className="mb-6">
        <Logo className="text-[22px]" />
      </header>
      <Suspense fallback={<Skeleton className="h-48 w-full rounded-2xl" />}>
        <Unsubscribe params={params} />
      </Suspense>
    </main>
  )
}

async function Unsubscribe({ params }: Pick<PageProps<"/u/[token]">, "params">) {
  await connection()
  const { token } = await params
  const target = z.uuid().safeParse(token).success ? await getUnsubscribeTarget(token) : null
  if (!target) {
    return (
      <section className="space-y-2 rounded-2xl border bg-white p-6">
        <h1 className="font-heading text-xl font-bold tracking-tight">Link not found</h1>
        <p className="text-sm text-muted-foreground">
          This unsubscribe link isn&apos;t valid. You can turn offers off on your loyalty card or order page.
        </p>
      </section>
    )
  }
  const how = target.channel === "email" ? "by email" : "as notifications"
  return (
    <section className="space-y-4 rounded-2xl border bg-white p-6">
      <div className="space-y-1">
        <h1 className="font-heading text-xl font-bold tracking-tight break-words">Stop offers from {target.restaurantName}?</h1>
        <p className="text-sm text-muted-foreground">
          You won&apos;t get offers or news from {target.restaurantName} {how} any more. Your profile, stamps and rewards
          stay as they are.
        </p>
      </div>
      <UnsubscribeButton token={token} restaurantName={target.restaurantName} how={how} />
      <Link
        href={`/b/${target.restaurantSlug}`}
        className="pressable flex min-h-11 items-center justify-center rounded-xl text-sm font-medium text-muted-foreground"
      >
        Go to {target.restaurantName}
      </Link>
    </section>
  )
}